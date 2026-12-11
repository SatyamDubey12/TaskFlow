import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { prisma } from './lib/prisma.js';
import authRoutes from './auth.js';
import workspaceRoutes from './workspace.js';
import boardRoutes from './board.js';
import cardRoutes from './card.js';
import commentRoutes from './comment.js';
import notificationRoutes from './notification.js';
import activityRoutes from './activity.js';
import { setupSocket } from './socket.js';
const app = express();
const httpServer = createServer(app);
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(cors({
    origin: CLIENT_URL,
    credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.get('/', (_req, res) => {
    res.json({ success: true, message: 'TaskFlow API is running' });
});
app.get('/api/health', async (_req, res) => {
    try {
        await prisma.$queryRaw `SELECT 1`;
        res.json({ success: true, status: 'healthy' });
    }
    catch {
        res.status(503).json({
            success: false,
            status: 'database unavailable',
        });
    }
});
app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/boards', boardRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/activity', activityRoutes);
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found',
    });
});
app.use((error, _req, res, _next) => {
    console.error('Server error:', error);
    if (res.headersSent)
        return;
    res.status(500).json({
        success: false,
        message: 'Internal server error',
    });
});
const io = setupSocket(httpServer);
httpServer.listen(PORT, () => {
    console.log(`TaskFlow API running on port ${PORT}`);
});
let shuttingDown = false;
async function shutdown() {
    if (shuttingDown)
        return;
    shuttingDown = true;
    console.log('Shutting down TaskFlow...');
    io.close();
    httpServer.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
//# sourceMappingURL=server.js.map