import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { prisma } from './lib/prisma.js';
let socketServer;
export function setupSocket(httpServer) {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new Error('JWT_SECRET missing in .env');
    const io = new Server(httpServer, {
        cors: {
            origin: 'http://localhost:5173',
            methods: ['GET', 'POST', 'PATCH', 'DELETE'],
        },
    });
    socketServer = io;
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            if (typeof token !== 'string')
                return next(new Error('Authentication required'));
            const decoded = jwt.verify(token, secret);
            if (typeof decoded === 'string' || !decoded.id)
                return next(new Error('Invalid token'));
            socket.data.user = decoded;
            next();
        }
        catch {
            next(new Error('Invalid or expired socket token'));
        }
    });
    io.on('connection', socket => {
        const user = socket.data.user;
        socket.on('join-workspace', async (workspaceId) => {
            try {
                if (typeof workspaceId !== 'string' || !workspaceId.trim())
                    return socket.emit('workspace-error', 'Invalid workspace');
                const member = await prisma.workspaceMember.findUnique({
                    where: {
                        workspaceId_userId: { workspaceId, userId: user.id },
                    },
                });
                if (!member)
                    return socket.emit('workspace-error', 'Access denied');
                await socket.join(`workspace:${workspaceId}`);
                socket.emit('workspace-joined', {
                    workspaceId,
                    role: member.role,
                    userId: user.id,
                });
                const sockets = await io
                    .in(`workspace:${workspaceId}`)
                    .fetchSockets();
                const activeUsers = sockets.map(item => ({
                    id: item.data.user.id,
                    name: item.data.user.name,
                }));
                io.to(`workspace:${workspaceId}`).emit('active-users', activeUsers);
            }
            catch {
                socket.emit('workspace-error', 'Unable to join workspace');
            }
        });
        socket.on('leave-workspace', async (workspaceId) => {
            if (typeof workspaceId !== 'string')
                return;
            await socket.leave(`workspace:${workspaceId}`);
            const sockets = await io
                .in(`workspace:${workspaceId}`)
                .fetchSockets();
            io.to(`workspace:${workspaceId}`).emit('active-users', sockets.map(item => ({
                id: item.data.user.id,
                name: item.data.user.name,
            })));
        });
        socket.on('disconnect', async () => {
            for (const room of socket.rooms) {
                if (!room.startsWith('workspace:'))
                    continue;
                const sockets = await io.in(room).fetchSockets();
                io.to(room).emit('active-users', sockets.map(item => ({
                    id: item.data.user.id,
                    name: item.data.user.name,
                })));
            }
        });
    });
    return io;
}
export async function revokeWorkspaceAccess(workspaceId, userId) {
    if (!socketServer)
        return;
    const room = `workspace:${workspaceId}`;
    const sockets = await socketServer.in(room).fetchSockets();
    for (const socket of sockets) {
        if (socket.data.user?.id === userId) {
            await socket.leave(room);
            socket.emit('workspace-access-revoked', { workspaceId });
        }
    }
    const remaining = await socketServer.in(room).fetchSockets();
    socketServer.to(room).emit('active-users', remaining.map(socket => ({
        id: socket.data.user.id,
        name: socket.data.user.name,
    })));
}
export function broadcastWorkspace(workspaceId, event, data) {
    if (!socketServer)
        return;
    socketServer.to(`workspace:${workspaceId}`).emit(event, data);
}
//# sourceMappingURL=socket.js.map