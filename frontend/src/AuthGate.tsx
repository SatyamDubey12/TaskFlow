
import { useEffect, useState } from 'react'
import App from './App'
import Login from './Login'
import Register from './Register'
import api from './services/api'
import { connectSocket, disconnectSocket } from './services/socket'
import { syncPendingOperations } from './services/syncManager'

type User = {
  id: string
  name: string
  email: string
}

export default function AuthGate() {
  const [user, setUser] = useState<User | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadWorkspace() {
    const { data } = await api.get('/workspaces')
    const workspace = data.workspaces?.[0]

    if (!workspace) throw new Error('Workspace not found')

    setWorkspaceId(workspace.id)
    setRole(workspace.role)
  }

  useEffect(() => {
    let active = true

    async function checkSession() {
      try {
        const { data } = await api.get('/auth/me')
        if (!active) return

        setUser(data.user)
        await loadWorkspace()
      } catch {
        if (active) {
          setUser(null)
          setWorkspaceId('')
          setRole('')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    checkSession()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!user || !workspaceId) {
      disconnectSocket()
      return
    }

    connectSocket(workspaceId)

    return () => disconnectSocket()
  }, [user?.id, workspaceId])

  useEffect(() => {
    if (!user || !workspaceId) return

    const sync = () => {
      if (navigator.onLine) {
        void syncPendingOperations(workspaceId)
      }
    }

    sync()
    window.addEventListener('online', sync)

    return () => {
      window.removeEventListener('online', sync)
    }
  }, [user?.id, workspaceId])

  async function handleLogin(newUser: User) {
    setError('')
    setLoading(true)
    setUser(newUser)

    try {
      await loadWorkspace()
    } catch {
      setUser(null)
      setWorkspaceId('')
      setRole('')
      setError('Workspace load failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleRegister(
    newUser: User,
    newWorkspaceId: string,
    newRole: string,
  ) {
    setUser(newUser)
    setWorkspaceId(newWorkspaceId)
    setRole(newRole)
    setError('')
  }

  async function handleLogout() {
    try {
      await api.post('/auth/logout')
    } catch {
      setError('Logout request failed. Please try again.')
      return
    }

    disconnectSocket()
    setUser(null)
    setWorkspaceId('')
    setRole('')
    setError('')
    setPage('login')
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading workspace...
      </div>
    )
  }

  if (user && error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => {
            setUser(null)
            setWorkspaceId('')
            setRole('')
            setError('')
          }}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-white"
        >
          Back to Login
        </button>
      </div>
    )
  }

  if (user && workspaceId) {
    return (
      <App
        user={user}
        workspaceId={workspaceId}
        role={role}
        onLogout={handleLogout}
      />
    )
  }

  if (page === 'register') {
    return (
      <Register
        onRegister={handleRegister}
        onLogin={() => setPage('login')}
      />
    )
  }

  return (
    <Login
      onLogin={handleLogin}
      onRegister={() => setPage('register')}
    />
  )
}
