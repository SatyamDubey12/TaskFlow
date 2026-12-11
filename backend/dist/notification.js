import { Router } from 'express';
import { prisma } from './lib/prisma.js';
import { auth } from './auth.js';
const router = Router();
router.use(auth);
// Get notifications
router.get('/', async (req, res) => {
    try {
        const user = req.user;
        const [notifications, unread] = await Promise.all([
            prisma.notification.findMany({
                where: { userId: user.id },
                orderBy: { createdAt: 'desc' },
                take: 50,
            }),
            prisma.notification.count({
                where: { userId: user.id, isRead: false },
            }),
        ]);
        res.json({ success: true, notifications, unread });
    }
    catch (error) {
        console.error('Notification error:', error);
        res.status(500).json({ message: 'Unable to load notifications' });
    }
});
// Mark one as read
router.patch('/:id/read', async (req, res) => {
    try {
        const user = req.user;
        const result = await prisma.notification.updateMany({
            where: { id: req.params.id, userId: user.id },
            data: { isRead: true },
        });
        if (!result.count)
            return res.status(404).json({ message: 'Notification not found' });
        res.json({ success: true, message: 'Marked as read' });
    }
    catch (error) {
        console.error('Mark read error:', error);
        res.status(500).json({ message: 'Update failed' });
    }
});
// Mark all as read
router.patch('/read-all', async (req, res) => {
    try {
        const user = req.user;
        await prisma.notification.updateMany({
            where: { userId: user.id, isRead: false },
            data: { isRead: true },
        });
        res.json({ success: true, message: 'All marked as read' });
    }
    catch (error) {
        console.error('Read all error:', error);
        res.status(500).json({ message: 'Update failed' });
    }
});
// Check cards due within 24 hours
router.post('/check-due', async (req, res) => {
    try {
        const user = req.user;
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const recent = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const cards = await prisma.card.findMany({
            where: {
                dueDate: { gte: now, lte: tomorrow },
                list: {
                    board: {
                        workspace: {
                            members: { some: { userId: user.id } },
                        },
                    },
                },
                OR: [
                    { assigneeName: user.name },
                    { assignees: { some: { userId: user.id } } },
                ],
            },
            select: { id: true, title: true },
        });
        const existing = await prisma.notification.findMany({
            where: {
                userId: user.id,
                type: 'DUE_SOON',
                cardId: { in: cards.map(card => card.id) },
                createdAt: { gte: recent },
            },
            select: { cardId: true },
        });
        const notified = new Set(existing.map(item => item.cardId));
        const pending = cards.filter(card => !notified.has(card.id));
        if (pending.length) {
            await prisma.notification.createMany({
                data: pending.map(card => ({
                    userId: user.id,
                    cardId: card.id,
                    type: 'DUE_SOON',
                    message: `${card.title} is due within 24 hours`,
                })),
            });
        }
        res.json({ success: true, created: pending.length });
    }
    catch (error) {
        console.error('Due check error:', error);
        res.status(500).json({ message: 'Due check failed' });
    }
});
export default router;
//# sourceMappingURL=notification.js.map