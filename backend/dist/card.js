import { Router } from 'express';
import { prisma } from './lib/prisma.js';
import { auth } from './auth.js';
import { broadcastWorkspace } from './socket.js';
const router = Router();
router.use(auth);
async function editableList(userId, listId) {
    return prisma.boardList.findFirst({
        where: {
            id: listId,
            board: {
                workspace: {
                    members: {
                        some: {
                            userId,
                            role: { in: ['OWNER', 'ADMIN', 'MEMBER'] },
                        },
                    },
                },
            },
        },
        include: { board: true },
    });
}
router.get('/', async (req, res) => {
    try {
        const user = req.user;
        const search = String(req.query.search || '');
        const assignee = String(req.query.assignee || '');
        const label = String(req.query.label || '');
        const due = String(req.query.due || '');
        const now = new Date();
        const cards = await prisma.card.findMany({
            where: {
                list: {
                    board: {
                        workspace: {
                            members: { some: { userId: user.id } },
                        },
                    },
                },
                ...(search && {
                    OR: [
                        { title: { contains: search } },
                        { description: { contains: search } },
                    ],
                }),
                ...(assignee && { assigneeName: assignee }),
                ...(label && {
                    labels: { some: { label: { name: label } } },
                }),
                ...(due === 'none' && { dueDate: null }),
                ...(due === 'overdue' && { dueDate: { lt: now } }),
                ...(due === 'week' && {
                    dueDate: {
                        gte: now,
                        lte: new Date(Date.now() + 7 * 86400000),
                    },
                }),
            },
            include: {
                labels: { include: { label: true } },
                comments: true,
            },
            orderBy: { position: 'asc' },
        });
        res.json({ success: true, cards });
    }
    catch {
        res.status(500).json({ message: 'Unable to load cards' });
    }
});
// Create card
router.post('/', async (req, res) => {
    try {
        const user = req.user;
        const { title, description, listId, priority, assigneeName, dueDate } = req.body;
        if (typeof title !== 'string' || !title.trim() || typeof listId !== 'string')
            return res.status(400).json({ message: 'Title and list required' });
        const list = await editableList(user.id, listId);
        if (!list)
            return res.status(403).json({ message: 'Permission denied' });
        if (priority && !['LOW', 'MEDIUM', 'HIGH'].includes(priority))
            return res.status(400).json({ message: 'Invalid priority' });
        const date = dueDate ? new Date(dueDate) : null;
        if (date && isNaN(date.getTime()))
            return res.status(400).json({ message: 'Invalid due date' });
        const card = await prisma.card.create({
            data: {
                title: title.trim(),
                description: description || '',
                listId,
                priority: priority || 'MEDIUM',
                assigneeName: assigneeName || 'Unassigned',
                dueDate: date,
                position: await prisma.card.count({ where: { listId } }),
            },
        });
        await prisma.activityLog.create({
            data: {
                action: 'CARD_CREATED',
                details: `Created card: ${card.title}`,
                workspaceId: list.board.workspaceId,
                userId: user.id,
                cardId: card.id,
            },
        });
        broadcastWorkspace(list.board.workspaceId, 'board-updated', {
            action: 'card.created',
            boardId: list.board.id,
            card,
        });
        res.status(201).json({ success: true, card });
    }
    catch {
        res.status(500).json({ message: 'Card creation failed' });
    }
});
// Update card with version conflict protection
router.patch('/:id', async (req, res) => {
    try {
        const user = req.user;
        const { id } = req.params;
        const { version, title, description, priority, status, assigneeName, dueDate, } = req.body;
        const card = await prisma.card.findFirst({
            where: {
                id,
                list: {
                    board: {
                        workspace: {
                            members: { some: { userId: user.id } },
                        },
                    },
                },
            },
            include: {
                list: { include: { board: true } },
            },
        });
        if (!card)
            return res.status(404).json({ message: 'Card not found' });
        const list = await editableList(user.id, card.listId);
        if (!list)
            return res.status(403).json({ message: 'Viewer cannot edit cards' });
        if (!Number.isInteger(version) || version !== card.version)
            return res.status(409).json({
                message: 'Card changed. Refresh and retry.',
                currentVersion: card.version,
            });
        if (priority !== undefined && !['LOW', 'MEDIUM', 'HIGH'].includes(priority))
            return res.status(400).json({ message: 'Invalid priority' });
        if (status !== undefined && !['TODO', 'IN_PROGRESS', 'DONE'].includes(status))
            return res.status(400).json({ message: 'Invalid status' });
        if (title !== undefined && (typeof title !== 'string' || !title.trim()))
            return res.status(400).json({ message: 'Invalid title' });
        const date = dueDate === undefined ? undefined : dueDate ? new Date(dueDate) : null;
        if (date instanceof Date && isNaN(date.getTime()))
            return res.status(400).json({ message: 'Invalid due date' });
        const result = await prisma.card.updateMany({
            where: { id, version },
            data: {
                ...(title !== undefined && { title: title.trim() }),
                ...(description !== undefined && { description }),
                ...(priority !== undefined && { priority }),
                ...(status !== undefined && { status }),
                ...(assigneeName !== undefined && { assigneeName }),
                ...(dueDate !== undefined && { dueDate: date }),
                version: { increment: 1 },
            },
        });
        if (!result.count)
            return res.status(409).json({ message: 'Card updated by another user' });
        const updated = await prisma.card.findUnique({ where: { id } });
        if (!updated)
            return res.status(404).json({ message: 'Card not found' });
        await prisma.activityLog.create({
            data: {
                action: 'CARD_UPDATED',
                details: `Updated card: ${updated.title}`,
                workspaceId: list.board.workspaceId,
                userId: user.id,
                cardId: id,
            },
        });
        broadcastWorkspace(list.board.workspaceId, 'board-updated', {
            action: 'card.updated',
            boardId: list.board.id,
            card: updated,
        });
        res.json({ success: true, card: updated });
    }
    catch {
        res.status(500).json({ message: 'Card update failed' });
    }
});
// Delete card
router.delete('/:id', async (req, res) => {
    try {
        const user = req.user;
        const card = await prisma.card.findFirst({
            where: {
                id: req.params.id,
                list: {
                    board: {
                        workspace: {
                            members: { some: { userId: user.id } },
                        },
                    },
                },
            },
            include: { list: { include: { board: true } } },
        });
        if (!card)
            return res.status(404).json({ message: 'Card not found' });
        const list = await editableList(user.id, card.listId);
        if (!list)
            return res.status(403).json({ message: 'Viewer cannot delete cards' });
        await prisma.activityLog.create({
            data: {
                action: 'CARD_DELETED',
                details: `Deleted card: ${card.title}`,
                workspaceId: list.board.workspaceId,
                userId: user.id,
                cardId: card.id,
            },
        });
        await prisma.card.delete({ where: { id: card.id } });
        broadcastWorkspace(list.board.workspaceId, 'board-updated', {
            action: 'card.deleted',
            boardId: list.board.id,
            cardId: card.id,
        });
        res.json({ success: true, message: 'Card deleted' });
    }
    catch {
        res.status(500).json({ message: 'Card deletion failed' });
    }
});
export default router;
//# sourceMappingURL=card.js.map