import { Router } from 'express';
import { prisma } from './lib/prisma.js';
import { auth } from './auth.js';
const router = Router();
router.use(auth);
const editableRoles = ['OWNER', 'ADMIN', 'MEMBER'];
// Get comments
router.get('/:cardId', async (req, res) => {
    try {
        const user = req.user;
        const card = await prisma.card.findFirst({
            where: {
                id: req.params.cardId,
                list: { board: { workspace: {
                            members: { some: { userId: user.id } },
                        } } },
            },
        });
        if (!card)
            return res.status(404).json({ message: 'Card not found' });
        const comments = await prisma.comment.findMany({
            where: { cardId: card.id },
            include: { author: { select: { id: true, name: true } } },
            orderBy: { createdAt: 'asc' },
        });
        res.json({ success: true, comments });
    }
    catch {
        res.status(500).json({ message: 'Unable to load comments' });
    }
});
// Add comment and notify mentions
router.post('/:cardId', async (req, res) => {
    try {
        const user = req.user;
        const content = req.body.content;
        if (typeof content !== 'string' || !content.trim())
            return res.status(400).json({ message: 'Comment required' });
        const card = await prisma.card.findFirst({
            where: {
                id: req.params.cardId,
                list: { board: { workspace: {
                            members: { some: { userId: user.id, role: { in: editableRoles } } },
                        } } },
            },
            include: { list: { include: { board: true } } },
        });
        if (!card)
            return res.status(403).json({ message: 'Permission denied' });
        const comment = await prisma.comment.create({
            data: { content: content.trim(), cardId: card.id, authorId: user.id },
            include: { author: { select: { id: true, name: true } } },
        });
        const names = [...content.matchAll(/@([a-zA-Z0-9_]+)/g)]
            .map(match => match[1]?.toLowerCase() || '');
        const members = await prisma.workspaceMember.findMany({
            where: { workspaceId: card.list.board.workspaceId, userId: { not: user.id } },
            include: { user: { select: { id: true, name: true } } },
        });
        const mentioned = members.filter(m => names.includes(m.user.name.toLowerCase()));
        if (mentioned.length)
            await prisma.notification.createMany({
                data: mentioned.map(m => ({
                    userId: m.userId, cardId: card.id, type: 'MENTION',
                    message: `${user.name} mentioned you in ${card.title}`,
                })),
            });
        res.status(201).json({ success: true, comment, notified: mentioned.length });
    }
    catch {
        res.status(500).json({ message: 'Comment creation failed' });
    }
});
// Delete own comment
router.delete('/item/:commentId', async (req, res) => {
    try {
        const user = req.user;
        const comment = await prisma.comment.findFirst({
            where: {
                id: req.params.commentId, authorId: user.id,
                card: { list: { board: { workspace: {
                                members: { some: { userId: user.id, role: { in: editableRoles } } },
                            } } } },
            },
        });
        if (!comment)
            return res.status(404).json({ message: 'Comment not found or permission denied' });
        await prisma.comment.delete({ where: { id: comment.id } });
        res.json({ success: true, message: 'Comment deleted' });
    }
    catch {
        res.status(500).json({ message: 'Comment deletion failed' });
    }
});
export default router;
//# sourceMappingURL=comment.js.map