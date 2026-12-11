
import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Search, LogOut, CheckCircle2 } from 'lucide-react'
import TaskModal from './components/TaskModal'
import type { Task, Status } from './types/task'
import { columns } from './types/task'

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('taskflow-tasks') || '[]')
    } catch { return [] }
  })
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('All')
  const [assignee, setAssignee] = useState('All')
  const [due, setDue] = useState('All')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [status, setStatus] = useState<Status>('To Do')

  useEffect(() => {
    localStorage.setItem('taskflow-tasks', JSON.stringify(tasks))
  }, [tasks])

  const filtered = useMemo(() => tasks.filter(t => {
    const today = new Date().toISOString().slice(0, 10)
    const week = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
    return (t.title + t.description).toLowerCase().includes(search.toLowerCase()) &&
      (priority === 'All' || t.priority === priority) &&
      (assignee === 'All' || t.assignee === assignee) &&
      (due === 'All' || (due === 'No date' ? !t.dueDate :
        due === 'Overdue' ? !!t.dueDate && t.dueDate < today && t.status !== 'Done' :
        !!t.dueDate && t.dueDate >= today && t.dueDate <= week))
  }), [tasks, search, priority, assignee, due])

  const completed = tasks.filter(t => t.status === 'Done').length
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0

  function openModal(task?: Task, col: Status = 'To Do') {
    setEditing(task || null)
    setStatus(task?.status || col)
    setModal(true)
  }

  function saveTask(data: Omit<Task, 'id' | 'comments' | 'checklist'>) {
    setTasks(p => editing
      ? p.map(t => t.id === editing.id ? { ...t, ...data } : t)
      : [{ ...data, id: crypto.randomUUID(), comments: [], checklist: [] }, ...p])
    setModal(false)
  }

  function move(id: string, col: Status) {
    setTasks(p => p.map(t => t.id === id ? { ...t, status: col } : t))
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('workspaceId')
    window.location.reload()
  }

  return (
    <main className="min-h-screen bg-slate-50 p-5 text-slate-800 md:p-8">
      <header className="mb-6 flex justify-between">
        <h1 className="text-2xl font-bold text-indigo-600">TaskFlow</h1>
        <button onClick={logout} className="flex gap-2 rounded-lg bg-red-50 p-2 text-red-600">
          <LogOut /> Logout
        </button>
      </header>

      <div className="mb-5 flex flex-wrap gap-3">
        <div className="flex items-center rounded-lg border bg-white px-3">
          <Search size={18} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search tasks" className="w-40 p-2 outline-none" />
        </div>
        <select className="rounded-lg border bg-white p-2" value={priority} onChange={e => setPriority(e.target.value)}>
          {['All', 'High', 'Medium', 'Low'].map(v => <option key={v}>{v}</option>)}
        </select>
        <select className="rounded-lg border bg-white p-2" value={assignee} onChange={e => setAssignee(e.target.value)}>
          {['All', ...new Set(tasks.map(t => t.assignee).filter(Boolean))].map(v => <option key={v}>{v}</option>)}
        </select>
        <select className="rounded-lg border bg-white p-2" value={due} onChange={e => setDue(e.target.value)}>
          {['All', 'Overdue', 'This week', 'No date'].map(v => <option key={v}>{v}</option>)}
        </select>
        <button onClick={() => { setSearch(''); setPriority('All'); setAssignee('All'); setDue('All') }}
          className="rounded-lg border bg-white px-3">Reset</button>
        <button onClick={() => openModal()} className="flex gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white">
          <Plus /> Create Task
        </button>
      </div>

      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[['Total', tasks.length], ['Completed', completed],
          ['Pending', tasks.length - completed], ['Progress', `${progress}%`]].map(([n, v]) => (
          <div key={n} className="rounded-xl border bg-white p-4">
            <p className="text-sm text-slate-500">{n}</p>
            <h2 className="text-2xl font-bold text-indigo-600">{v}</h2>
          </div>
        ))}
      </section>

      <div className="mb-5 h-3 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full bg-indigo-600" style={{ width: `${progress}%` }} />
      </div>

      <div className="grid items-start gap-4 md:grid-cols-3">
        {columns.map(col => (
          <section key={col} onDragOver={e => e.preventDefault()}
            onDrop={e => move(e.dataTransfer.getData('text/plain'), col)}
            className="rounded-xl bg-slate-100 p-3">
            <div className="mb-3 flex justify-between font-bold">
              {col}<button onClick={() => openModal(undefined, col)}><Plus /></button>
            </div>
            {filtered.filter(t => t.status === col).map(t => (
              <article key={t.id} draggable
                onDragStart={e => e.dataTransfer.setData('text/plain', t.id)}
                className="task-card mb-3 rounded-xl border bg-white p-4">
                <div className="flex justify-between">
                  <span className="text-xs text-indigo-600">{t.label}</span>
                  <div className="flex gap-2">
                    <button onClick={() => openModal(t)}><Pencil size={16} /></button>
                    <button onClick={() => setTasks(p => p.filter(x => x.id !== t.id))}><Trash2 size={16} /></button>
                  </div>
                </div>
                <h3 className="my-3 font-semibold">{t.title}</h3>
                <p className="text-sm text-slate-500">{t.description}</p>
                <p className="mt-3 text-xs">{t.priority} · {t.assignee}</p>
                <p className="text-xs text-slate-400">{t.dueDate || 'No due date'}</p>
                {t.status === 'Done' && <CheckCircle2 className="mt-2 text-green-600" size={18} />}
              </article>
            ))}
          </section>
        ))}
      </div>

      {modal && <TaskModal task={editing} status={status}
        onClose={() => setModal(false)} onSave={saveTask} />}
    </main>
  )
}
