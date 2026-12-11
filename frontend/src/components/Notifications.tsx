
import { useEffect, useState } from 'react'
import { Bell, CheckCheck, Clock, Check } from 'lucide-react'
import api from '../services/api'

type NotificationItem = {
  id: string
  type: string
  message: string
  isRead: boolean
  createdAt: string
  cardId?: string | null
}

type Props = { panel: string }

export default function Notifications({ panel }: Props) {
  const [items, setItems] = useState<NotificationItem[]>([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    try {
      setError('')
      const res = await api.get('/notifications')
      setItems(res.data.notifications || [])
      setUnread(res.data.unread || 0)
    } catch {
      setError('Notifications load nahi ho payi.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const run = async () => {
      try {
        await api.post('/notifications/check-due')
      } catch {
        // Existing notifications will still be loaded.
      }
      await load()
    }
    run()
  }, [])

  const markRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`)
      setItems(old => old.map(n =>
        n.id === id ? { ...n, isRead: true } : n
      ))
      setUnread(old => Math.max(0, old - 1))
    } catch {
      setError('Notification update nahi hui.')
    }
  }

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all')
      setItems(old => old.map(n => ({ ...n, isRead: true })))
      setUnread(0)
    } catch {
      setError('Notifications update nahi hui.')
    }
  }

  const card = `rounded-xl border p-4 ${panel}`

  return (
    <div className="min-h-screen space-y-5 bg-[#0b1425] text-white">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Notifications</h2>
          <p className="text-sm text-slate-400">
            {unread} unread notifications
          </p>
        </div>
        <button onClick={markAll}
          disabled={!unread}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm disabled:opacity-40">
          <CheckCheck size={17} /> Mark all read
        </button>
      </header>

      {error && <p className="text-sm text-rose-400">{error}</p>}
      {loading && <p className="text-slate-400">Loading...</p>}

      {!loading && !items.length && (
        <div className={`${card} py-12 text-center`}>
          <Bell className="mx-auto mb-3 text-slate-500" size={35} />
          <p>No notifications yet.</p>
        </div>
      )}

      <div className="space-y-3">
        {items.map(n => (
          <article key={n.id}
            className={`${card} flex items-start gap-3 ${
              n.isRead ? 'opacity-65' : 'border-blue-500/60'
            }`}>
            <div className="rounded-xl bg-blue-500/15 p-3 text-blue-400">
              {n.type === 'DUE_SOON'
                ? <Clock size={20} />
                : <Bell size={20} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{n.message}</p>
              <p className="mt-2 text-xs text-slate-400">
                {new Date(n.createdAt).toLocaleString()}
              </p>
              {!n.isRead && (
                <button onClick={() => markRead(n.id)}
                  className="mt-3 flex items-center gap-1 text-sm text-blue-400">
                  <Check size={15} /> Mark as read
                </button>
              )}
            </div>
            {!n.isRead && (
              <span className="mt-2 h-2 w-2 rounded-full bg-blue-500" />
            )}
          </article>
        ))}
      </div>
    </div>
  )
}
