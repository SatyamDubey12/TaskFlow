import { Router } from 'express';
import { randomBytes } from 'crypto';
import { prisma } from './lib/prisma.js';
import { auth } from './auth.js';
import { revokeWorkspaceAccess } from './socket.js';
const router = Router();
router.use(auth);
const manager = (role) => ['OWNER', 'ADMIN'].includes(role);
const getMember = (workspaceId, userId) => prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
});
// List workspaces
router.get('/', async (req, res) => {
    try {
        const user = req.user;
        const workspaces = await prisma.workspace.findMany({
            where: { members: { some: { userId: user.id } } },
            include: {
                _count: { select: { boards: true, members: true } },
                members: { where: { userId: user.id }, select: { role: true } },
            },
        });
        res.json({
            success: true,
            workspaces: workspaces.map(w => ({
                ...w, role: w.ownerId === user.id ? 'OWNER' : w.members[0]?.role || 'VIEWER',
            })),
        });
    }
    catch {
        res.status(500).json({ message: 'Unable to load workspaces' });
    }
});
// Create workspace
router.post('/', async (req, res) => {
    try {
        const user = req.user;
        const name = req.body.name;
        if (typeof name !== 'string' || !name.trim())
            return res.status(400).json({ message: 'Workspace name required' });
        const workspace = await prisma.workspace.create({
            data: {
                name: name.trim(), ownerId: user.id,
                members: { create: { userId: user.id, role: 'OWNER' } },
            },
        });
        res.status(201).json({ success: true, workspace });
    }
    catch {
        res.status(500).json({ message: 'Workspace creation failed' });
    }
});
// Get invite
router.get('/:workspaceId/invite', async (req, res) => {
    try {
        const user = req.user;
        const { workspaceId } = req.params;
        const member = await getMember(workspaceId, user.id);
        if (!member || !manager(member.role))
            return res.status(403).json({ message: 'Permission denied' });
        const invite = await prisma.workspace.findUnique({
            where: { id: workspaceId },
            select: { inviteCode: true, inviteExpiresAt: true },
        });
        if (!invite)
            return res.status(404).json({ message: 'Workspace not found' });
        res.json({ success: true, invite, expired: !invite.inviteExpiresAt || invite.inviteExpiresAt <= new Date() });
    }
    catch {
        res.status(500).json({ message: 'Unable to load invite' });
    }
});
// Generate invite (7 days)
router.post('/:workspaceId/invite', async (req, res) => {
    try {
        const user = req.user;
        const { workspaceId } = req.params;
        const member = await getMember(workspaceId, user.id);
        if (!member || !manager(member.role))
            return res.status(403).json({ message: 'Permission denied' });
        const invite = await prisma.workspace.update({
            where: { id: workspaceId },
            data: {
                inviteCode: randomBytes(24).toString('hex'),
                inviteExpiresAt: new Date(Date.now() + 7 * 86400000),
            },
            select: { id: true, name: true, inviteCode: true, inviteExpiresAt: true },
        });
        res.json({ success: true, invite });
    }
    catch {
        res.status(500).json({ message: 'Invite generation failed' });
    }
});
// Revoke invite
router.delete('/:workspaceId/invite', async (req, res) => {
    try {
        const user = req.user;
        const { workspaceId } = req.params;
        const member = await getMember(workspaceId, user.id);
        if (!member || !manager(member.role))
            return res.status(403).json({ message: 'Permission denied' });
        await prisma.workspace.update({
            where: { id: workspaceId },
            data: { inviteCode: null, inviteExpiresAt: null },
        });
        res.json({ success: true, message: 'Invite revoked' });
    }
    catch {
        res.status(500).json({ message: 'Invite revocation failed' });
    }
});
// List members
router.get('/:workspaceId/members', async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const user = req.user;
        if (!await getMember(workspaceId, user.id))
            return res.status(403).json({ message: 'Access denied' });
        const members = await prisma.workspaceMember.findMany({
            where: { workspaceId },
            include: { user: { select: { id: true, name: true, email: true } } },
        });
        res.json({ success: true, members });
    }
    catch {
        res.status(500).json({ message: 'Unable to load members' });
    }
});
// Add registered member
router.post('/:workspaceId/members', async (req, res) => {
    try {
        const { workspaceId } = req.params;
        const user = req.user;
        const actor = await getMember(workspaceId, user.id);
        if (!actor || !manager(actor.role))
            return res.status(403).json({ message: 'Permission denied' });
        const email = req.body.email;
        if (typeof email !== 'string' || !email.trim())
            return res.status(400).json({ message: 'Email required' });
        const target = await prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() },
        });
        if (!target)
            return res.status(404).json({ message: 'User not registered' });
        if (await getMember(workspaceId, target.id))
            return res.status(409).json({ message: 'Already a member' });
        const member = await prisma.workspaceMember.create({
            data: { workspaceId, userId: target.id, role: 'MEMBER' },
            include: { user: { select: { id: true, name: true, email: true } } },
        });
        res.status(201).json({ success: true, member });
    }
    catch {
        res.status(500).json({ message: 'Unable to add member' });
    }
});
// Change role
router.patch('/:workspaceId/members/:userId', async (req, res) => {
    try {
        const { workspaceId, userId } = req.params;
        const user = req.user;
        const role = req.body.role;
        if (!['ADMIN', 'MEMBER', 'VIEWER'].includes(role))
            return res.status(400).json({ message: 'Invalid role' });
        const actor = await getMember(workspaceId, user.id);
        const target = await getMember(workspaceId, userId);
        if (!actor || !manager(actor.role))
            return res.status(403).json({ message: 'Permission denied' });
        if (!target || target.role === 'OWNER')
            return res.status(403).json({ message: 'Cannot change owner role' });
        if (actor.role === 'ADMIN' && (target.role === 'ADMIN' || role === 'ADMIN'))
            return res.status(403).json({ message: 'Only OWNER can manage ADMIN roles' });
        const updated = await prisma.workspaceMember.update({
            where: { workspaceId_userId: { workspaceId, userId } },
            data: { role },
        });
        await revokeWorkspaceAccess(workspaceId, userId);
        res.json({ success: true, member: updated });
    }
    catch {
        res.status(500).json({ message: 'Role update failed' });
    }
});
// Remove member
router.delete('/:workspaceId/members/:userId', async (req, res) => {
    try {
        const { workspaceId, userId } = req.params;
        const user = req.user;
        const actor = await getMember(workspaceId, user.id);
        const target = await getMember(workspaceId, userId);
        if (!actor || !manager(actor.role))
            return res.status(403).json({ message: 'Permission denied' });
        if (!target || target.role === 'OWNER')
            return res.status(403).json({ message: 'Cannot remove owner' });
        if (actor.role === 'ADMIN' && target.role === 'ADMIN')
            return res.status(403).json({ message: 'Cannot remove another admin' });
        await prisma.workspaceMember.delete({
            where: { workspaceId_userId: { workspaceId, userId } },
        });
        await revokeWorkspaceAccess(workspaceId, userId);
        res.json({ success: true, message: 'Member removed' });
    }
    catch {
        res.status(500).json({ message: 'Member removal failed' });
    }
});
export default router;
//# sourceMappingURL=workspace.js.map