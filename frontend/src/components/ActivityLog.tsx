
import { useEffect, useState } from 'react'
import { History, RefreshCw } from 'lucide-react'
import api from '../services/api'

type Activity = {
  id: string
  action: string
  createdAt: string
  user?: { name: string }
  card?: { title: string } | null
}

type Props = {
  workspaceId: string
  panel: string
}

export default function ActivityLog({ workspaceId, panel }: Props) {
  const [items, setItems] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    try {
      setLoading(true)
      const res = await api.get(`/activity/${workspaceId}`)
      setItems(res.data.activities || [])
      setError('')
    } catch {
      setError('Activity load nahi ho payi.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (workspaceId) load()
  }, [workspaceId])

  return (
    <section className={`min-h-screen space-y-5 rounded-2xl border p-5 ${panel}`}>
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Activity Log</h2>
          <p className="text-sm text-slate-400">Workspace history</p>
        </div>
        <button onClick={load} className="rounded-xl bg-blue-600 p-3 text-white">
          <RefreshCw size={18}/>
        </button>
      </header>

      {loading && <p>Loading activities...</p>}
      {error && <p className="text-rose-400">{error}</p>}

      {!loading && !items.length && (
        <p className="py-10 text-center text-slate-400">No activity found.</p>
      )}

      {items.map(item => (
        <article key={item.id} className="flex gap-3 border-b border-slate-700 py-4">
          <div className="rounded-xl bg-blue-500/15 p-3 text-blue-400">
            <History size={19}/>
          </div>
          <div>
            <p className="font-medium">{item.user?.name || 'Member'} {item.action}</p>
            {item.card && <p className="text-sm text-slate-400">{item.card.title}</p>}
            <p className="mt-1 text-xs text-slate-500">
              {new Date(item.createdAt).toLocaleString()}
            </p>
          </div>
        </article>
      ))}
    </section>
  )
}
