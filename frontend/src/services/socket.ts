
import { io, type Socket } from 'socket.io-client'

let socket: Socket | null = null

export function connectSocket(workspaceId: string) {
  if (!workspaceId) {
    throw new Error('Workspace ID is required')
  }

  if (socket?.connected) {
    socket.emit('leave-workspace', workspaceId)
    socket.disconnect()
  }

  socket = io(
    import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, '') ||
      'http://localhost:5000',
    {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    },
  )

  socket.on('connect', () => {
    socket?.emit('join-workspace', workspaceId)
  })

  return socket
}

export function getSocket() {
  return socket
}

export function disconnectSocket() {
  if (!socket) return

  socket.removeAllListeners()
  socket.disconnect()
  socket = null
}
