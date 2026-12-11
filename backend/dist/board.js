import { Router } from 'express';
import { prisma } from './lib/prisma.js';
import { auth } from './auth.js';
const router = Router();
router.use(auth);
const canEdit = (role) => ['OWNER', 'ADMIN', 'MEMBER'].includes(role);
async function boardAccess(id, userId) {
    const board = await prisma.board.findUnique({ where: { id } });
    if (!board)
        return { board: null, member: null };
    const member = await prisma.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId: board.workspaceId, userId } },
    });
    return { board, member };
}
async function listAccess(id, userId) {
    const list = await prisma.boardList.findUnique({
        where: { id }, include: { board: true },
    });
    if (!list)
        return { list: null, member: null };
    const member = await prisma.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId: list.board.workspaceId, userId } },
    });
    return { list, member };
}
router.get('/workspace/:workspaceId', async (req, res) => {
    try {
        const user = req.user;
        const workspaceId = req.params.workspaceId;
        const member = await prisma.workspaceMember.findUnique({
            where: { workspaceId_userId: { workspaceId, userId: user.id } },
        });
        if (!member)
            return res.status(403).json({ message: 'Access denied' });
        const boards = await prisma.board.findMany({
            where: { workspaceId },
            include: { lists: { orderBy: { position: 'asc' }, include: {
                        cards: { orderBy: { position: 'asc' }, include: {
                                labels: { include: { label: true } }, comments: true,
                            } },
                    } } },
            orderBy: { createdAt: 'asc' },
        });
        res.json({ success: true, boards });
    }
    catch {
        res.status(500).json({ message: 'Unable to load boards' });
    }
});
router.post('/', async (req, res) => {
    try {
        const user = req.user;
        const { title, workspaceId } = req.body;
        if (typeof title !== 'string' || !title.trim() || !workspaceId)
            return res.status(400).json({ message: 'Title and workspace required' });
        const member = await prisma.workspaceMember.findUnique({
            where: { workspaceId_userId: { workspaceId, userId: user.id } },
        });
        if (!member || !canEdit(member.role))
            return res.status(403).json({ message: 'Permission denied' });
        const board = await prisma.board.create({ data: {
                title: title.trim(), workspaceId, createdById: user.id,
                lists: { create: ['To Do', 'In Progress', 'Done'].map((title, position) => ({ title, position })) },
            }, include: { lists: true } });
        res.status(201).json({ success: true, board });
    }
    catch {
        res.status(500).json({ message: 'Board creation failed' });
    }
});
router.patch('/:boardId', async (req, res) => {
    try {
        const user = req.user;
        const { board, member } = await boardAccess(req.params.boardId, user.id);
        if (!board)
            return res.status(404).json({ message: 'Board not found' });
        if (!member || !canEdit(member.role))
            return res.status(403).json({ message: 'Permission denied' });
        if (typeof req.body.title !== 'string' || !req.body.title.trim())
            return res.status(400).json({ message: 'Title required' });
        const updated = await prisma.board.update({
            where: { id: board.id }, data: { title: req.body.title.trim() },
        });
        res.json({ success: true, board: updated });
    }
    catch {
        res.status(500).json({ message: 'Board update failed' });
    }
});
async function archiveBoard(req, res, archived) {
    try {
        const user = req.user;
        const { board, member } = await boardAccess(String(req.params.boardId), user.id);
        if (!board)
            return res.status(404).json({ message: 'Board not found' });
        if (!member || !canEdit(member.role))
            return res.status(403).json({ message: 'Permission denied' });
        const updated = await prisma.board.update({
            where: { id: board.id }, data: { archived },
        });
        res.json({ success: true, board: updated });
    }
    catch {
        res.status(500).json({ message: 'Board archive failed' });
    }
}
router.patch('/:boardId/archive', (req, res) => archiveBoard(req, res, true));
router.patch('/:boardId/restore', (req, res) => archiveBoard(req, res, false));
router.delete('/:boardId', async (req, res) => {
    try {
        const user = req.user;
        const { board, member } = await boardAccess(req.params.boardId, user.id);
        if (!board)
            return res.status(404).json({ message: 'Board not found' });
        if (!member || !canEdit(member.role))
            return res.status(403).json({ message: 'Permission denied' });
        await prisma.board.delete({ where: { id: board.id } });
        res.json({ success: true, message: 'Board deleted' });
    }
    catch {
        res.status(500).json({ message: 'Board deletion failed' });
    }
});
router.post('/:boardId/lists', async (req, res) => {
    try {
        const user = req.user;
        const { board, member } = await boardAccess(req.params.boardId, user.id);
        if (!board)
            return res.status(404).json({ message: 'Board not found' });
        if (!member || !canEdit(member.role) || board.archived)
            return res.status(403).json({ message: 'Permission denied' });
        if (typeof req.body.title !== 'string' || !req.body.title.trim())
            return res.status(400).json({ message: 'Title required' });
        const last = await prisma.boardList.findFirst({
            where: { boardId: board.id }, orderBy: { position: 'desc' },
        });
        const list = await prisma.boardList.create({ data: {
                title: req.body.title.trim(), boardId: board.id,
                position: (last?.position ?? -1) + 1,
            } });
        res.status(201).json({ success: true, list });
    }
    catch {
        res.status(500).json({ message: 'List creation failed' });
    }
});
router.patch('/lists/:listId', async (req, res) => {
    try {
        const user = req.user;
        const { list, member } = await listAccess(req.params.listId, user.id);
        if (!list)
            return res.status(404).json({ message: 'List not found' });
        if (!member || !canEdit(member.role) || list.archived || list.board.archived)
            return res.status(403).json({ message: 'Permission denied' });
        if (typeof req.body.title !== 'string' || !req.body.title.trim())
            return res.status(400).json({ message: 'Title required' });
        const updated = await prisma.boardList.update({
            where: { id: list.id }, data: { title: req.body.title.trim() },
        });
        res.json({ success: true, list: updated });
    }
    catch {
        res.status(500).json({ message: 'List update failed' });
    }
});
async function archiveList(req, res, archived) {
    try {
        const user = req.user;
        const { list, member } = await listAccess(String(req.params.listId), user.id);
        if (!list)
            return res.status(404).json({ message: 'List not found' });
        if (!member || !canEdit(member.role) || list.board.archived)
            return res.status(403).json({ message: 'Permission denied' });
        const updated = await prisma.boardList.update({
            where: { id: list.id }, data: { archived },
        });
        res.json({ success: true, list: updated });
    }
    catch {
        res.status(500).json({ message: 'List archive failed' });
    }
}
router.patch('/lists/:listId/archive', (req, res) => archiveList(req, res, true));
router.patch('/lists/:listId/restore', (req, res) => archiveList(req, res, false));
router.delete('/lists/:listId', async (req, res) => {
    try {
        const user = req.user;
        const { list, member } = await listAccess(req.params.listId, user.id);
        if (!list)
            return res.status(404).json({ message: 'List not found' });
        if (!member || !canEdit(member.role))
            return res.status(403).json({ message: 'Permission denied' });
        await prisma.boardList.delete({ where: { id: list.id } });
        res.json({ success: true, message: 'List deleted' });
    }
    catch {
        res.status(500).json({ message: 'List deletion failed' });
    }
});
export default router;
//# sourceMappingURL=board.js.map