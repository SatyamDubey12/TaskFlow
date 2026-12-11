
import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import type { Server as HttpServer } from 'http'
import { prisma } from './lib/prisma.js'

type SocketUser = {
  id: string
  name: string
  email: string
}

let socketServer: Server

function getCookieToken(cookieHeader?: string): string | null {
  if (!cookieHeader) return null

  const cookie = cookieHeader
    .split(';')
    .map(item => item.trim())
    .find(item => item.startsWith('taskflow_token='))

  if (!cookie) return null

  try {
    return decodeURIComponent(cookie.slice('taskflow_token='.length))
  } catch {
    return null
  }
}

async function emitActiveUsers(io: Server, room: string) {
  const sockets = await io.in(room).fetchSockets()

  io.to(room).emit('active-users', sockets.map(socket => ({
    id: (socket.data.user as SocketUser).id,
    name: (socket.data.user as SocketUser).name,
  })))
}

export function setupSocket(httpServer: HttpServer) {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET missing in .env')

  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  })

  socketServer = io

  io.use((socket, next) => {
    try {
      const token = getCookieToken(socket.handshake.headers.cookie)
      if (!token) return next(new Error('Authentication required'))

      const decoded = jwt.verify(token, secret)

      if (
        typeof decoded === 'string' ||
        typeof decoded.id !== 'string' ||
        typeof decoded.name !== 'string' ||
        typeof decoded.email !== 'string'
      ) {
        return next(new Error('Invalid token'))
      }

      socket.data.user = {
        id: decoded.id,
        name: decoded.name,
        email: decoded.email,
      } satisfies SocketUser

      next()
    } catch {
      next(new Error('Invalid or expired socket token'))
    }
  })

  io.on('connection', socket => {
    const user = socket.data.user as SocketUser

    socket.on('join-workspace', async (workspaceId: string) => {
      try {
        if (typeof workspaceId !== 'string' || !workspaceId.trim()) {
          return socket.emit('workspace-error', 'Invalid workspace')
        }

        const member = await prisma.workspaceMember.findUnique({
          where: {
            workspaceId_userId: { workspaceId, userId: user.id },
          },
        })

        if (!member) {
          return socket.emit('workspace-error', 'Access denied')
        }

        const room = `workspace:${workspaceId}`
        await socket.join(room)

        socket.emit('workspace-joined', {
          workspaceId,
          role: member.role,
          userId: user.id,
        })

        await emitActiveUsers(io, room)
      } catch {
        socket.emit('workspace-error', 'Unable to join workspace')
      }
    })

    socket.on('leave-workspace', async (workspaceId: string) => {
      if (typeof workspaceId !== 'string') return

      const room = `workspace:${workspaceId}`
      await socket.leave(room)
      await emitActiveUsers(io, room)
    })

    socket.on('disconnect', async () => {
      for (const room of socket.rooms) {
        if (room.startsWith('workspace:')) {
          await emitActiveUsers(io, room)
        }
      }
    })
  })

  return io
}

export async function revokeWorkspaceAccess(
  workspaceId: string,
  userId: string,
) {
  if (!socketServer) return

  const room = `workspace:${workspaceId}`
  const sockets = await socketServer.in(room).fetchSockets()

  for (const socket of sockets) {
    if ((socket.data.user as SocketUser)?.id === userId) {
      await socket.leave(room)
      socket.emit('workspace-access-revoked', { workspaceId })
    }
  }

  await emitActiveUsers(socketServer, room)
}

export function broadcastWorkspace(
  workspaceId: string,
  event: string,
  data: unknown,
) {
  if (!socketServer) return
  socketServer.to(`workspace:${workspaceId}`).emit(event, data)
}
