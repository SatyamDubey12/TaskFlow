
import { useMemo, useState } from 'react'
import { Search, Pencil, Trash2, CalendarDays } from 'lucide-react'
import type { Task, Status } from '../types/task'
import { columns } from '../types/task'

type Props = {
  tasks: Task[]
  name: string
  panel: string
  canEdit: boolean
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
  onMove: (id: string, status: Status) => void
}

export default function MyTasks({ tasks, name, canEdit, onEdit, onDelete, onMove }: Props) {
  const [tab, setTab] = useState<'Assigned' | 'Completed'>('Assigned')
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('All')
  const [due, setDue] = useState('All')

  const today = new Date().toISOString().slice(0, 10)
  const week = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  const mine = (t: Task) => t.assignee.toLowerCase() === name.toLowerCase()

  const filtered = useMemo(() => tasks.filter(t => {
    const assigned = mine(t) && (tab === 'Completed' ? t.status === 'Done' : t.status !== 'Done')
    const text = t.title.toLowerCase().includes(search.toLowerCase())
    const level = priority === 'All' || t.priority === priority
    const date = due === 'All' ||
      (due === 'Overdue' && !!t.dueDate && t.dueDate < today) ||
      (due === 'This Week' && !!t.dueDate && t.dueDate >= today && t.dueDate <= week) ||
      (due === 'No Due Date' && !t.dueDate)
    return assigned && text && level && date
  }), [tasks, name, tab, search, priority, due, today, week])

  const card = 'rounded-xl border border-slate-700 bg-[#111c31] p-4'
  const input = 'rounded-xl border border-slate-700 bg-[#17243b] p-3 text-sm text-white outline-none'

  return (
    <div className="min-h-screen space-y-5 bg-[#0b1425] text-white">
      <header>
        <h2 className="text-2xl font-bold">My Tasks</h2>
        <p className="text-sm text-slate-400">Manage your assigned work.</p>
      </header>

      <div className="flex gap-2">
        {(['Assigned', 'Completed'] as const).map(v => (
          <button key={v} onClick={() => setTab(v)}
            className={`rounded-xl px-5 py-2 ${tab === v ? 'bg-blue-600' : 'border border-slate-700'}`}>
            {v}
          </button>
        ))}
      </div>

      <div className={`${card} grid gap-3 md:grid-cols-3`}>
        <div className="relative">
          <Search className="absolute left-3 top-3" size={18} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search tasks..." className={`${input} w-full pl-10`} />
        </div>
        <select value={priority} onChange={e => setPriority(e.target.value)} className={input}>
          {['All', 'High', 'Medium', 'Low'].map(v => <option key={v}>{v}</option>)}
        </select>
        <select value={due} onChange={e => setDue(e.target.value)} className={input}>
          {['All', 'Overdue', 'This Week', 'No Due Date'].map(v => <option key={v}>{v}</option>)}
        </select>
      </div>

      {tab === 'Assigned' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {columns.filter(c => c !== 'Done').map(status => {
            const items = filtered.filter(t => t.status === status)
            return (
              <section key={status} className={card}>
                <h3 className="mb-4 font-bold">{status} ({items.length})</h3>
                {items.map(t => (
                  <article key={t.id} className="mb-3 rounded-xl border border-slate-700 bg-[#17243b] p-4">
                    <div className="flex justify-between gap-2">
                      <strong>{t.title}</strong>
                      <span className="text-xs text-blue-400">{t.priority}</span>
                    </div>
                    <p className="my-2 text-sm text-slate-400">{t.description || 'No description'}</p>
                    <p className="text-xs text-slate-400">
                      {t.label || 'No label'} · <CalendarDays className="inline" size={13} /> {t.dueDate || 'No due date'}
                    </p>
                    {canEdit && <div className="mt-3 flex flex-wrap gap-2">
                      <button onClick={() => onEdit(t)} className="rounded-lg bg-blue-600/20 p-2 text-blue-300"><Pencil size={15} /></button>
                      <button onClick={() => onDelete(t.id)} className="rounded-lg bg-rose-600/20 p-2 text-rose-300"><Trash2 size={15} /></button>
                      <select value={t.status} onChange={e => onMove(t.id, e.target.value as Status)} className={`${input} ml-auto`}>
                        {columns.map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>}
                  </article>
                ))}
                {!items.length && <p className="text-sm text-slate-500">No tasks here.</p>}
              </section>
            )
          })}
        </div>
      ) : (
        <section className={card}>
          {filtered.map(t => <p key={t.id} className="border-b border-slate-700 py-3">{t.title} · {t.priority}</p>)}
        </section>
      )}

      {!filtered.length && <p className={`${card} text-center text-slate-400`}>No tasks found.</p>}
    </div>
  )
}
