import { Router } from 'express';
import { prisma } from './lib/prisma.js';
import { auth } from './auth.js';
const router = Router();
router.use(auth);
// Get workspace activity
router.get('/:workspaceId', async (req, res) => {
    try {
        const user = req.user;
        const { workspaceId } = req.params;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
        const skip = (page - 1) * limit;
        const member = await prisma.workspaceMember.findUnique({
            where: {
                workspaceId_userId: { workspaceId, userId: user.id },
            },
        });
        if (!member) {
            return res.status(403).json({ message: 'Access denied' });
        }
        const action = req.query.action;
        const where = {
            workspaceId,
            ...(typeof action === 'string' && action.trim()
                ? { action: action.trim() }
                : {}),
        };
        const [activities, total] = await Promise.all([
            prisma.activityLog.findMany({
                where,
                include: {
                    user: { select: { id: true, name: true } },
                    card: { select: { id: true, title: true } },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.activityLog.count({ where }),
        ]);
        res.json({
            success: true,
            activities,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    }
    catch (error) {
        console.error('Activity error:', error);
        res.status(500).json({ message: 'Unable to load activity' });
    }
});
export default router;
//# sourceMappingURL=activity.js.map