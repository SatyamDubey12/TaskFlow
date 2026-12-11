
import { useEffect, useState } from 'react'
import {
  Plus, LogOut, Bell, Moon, Sun, Search, LayoutDashboard,
  ClipboardList, History, Users, Settings, Menu, X,
} from 'lucide-react'
import TaskModal from './components/TaskModal'
import Dashboard from './components/Dashboard'
import MyTasks from './components/MyTasks'
import Members from './components/Members'
import Notifications from './components/Notifications'
import ActivityLog from './components/ActivityLog'
import SettingsPage from './components/Settings'
import type { Task, Status } from './types/task'
import {
  loadBoardTasks, queueCreateTask, queueUpdateTask,
  queueMoveTask, queueDeleteTask,
} from './services/taskService'
import { syncPendingOperations } from './services/syncManager'

type User = { id: string; name: string; email: string }
type FormData = {
  title: string
  description: string
  status: Status
  priority: Task['priority']
  assignee: string
  label: string
  dueDate: string
}
type Props = {
  user: User
  workspaceId: string
  role: string
  onLogout: () => Promise<void> | void
}

export default function App({
  user, workspaceId, role: initialRole, onLogout,
}: Props) {
  const role = initialRole || 'VIEWER'
  const name = user.name || 'Member'
  const canEdit = ['OWNER', 'ADMIN', 'MEMBER'].includes(role)
  const canManageMembers = ['OWNER', 'ADMIN'].includes(role)

  const [tasks, setTasks] = useState<Task[]>([])
  const [lists, setLists] = useState<{ id: string; title: string }[]>([])
  const [boardId, setBoardId] = useState('')
  const [logs, setLogs] = useState<string[]>([])
  const [dark, setDark] = useState(
    localStorage.getItem('taskflow-theme') === 'dark',
  )
  const [page, setPage] = useState('Dashboard')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [status, setStatus] = useState<Status>('To Do')
  const [loading, setLoading] = useState(true)
  const [connection, setConnection] = useState(
    navigator.onLine ? 'Online' : 'Offline',
  )

  async function refreshTasks() {
    const data = await loadBoardTasks(workspaceId)
    setBoardId(data.boardId)
    setLists(data.lists.map(item => ({
      id: item.id,
      title: item.title,
    })))
    setTasks(data.tasks)
  }

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        const data = await loadBoardTasks(workspaceId)
        if (!active) return
        setBoardId(data.boardId)
        setLists(data.lists.map(item => ({
          id: item.id,
          title: item.title,
        })))
        setTasks(data.tasks)
      } catch {
        if (active) setConnection('Offline')
      } finally {
        if (active) setLoading(false)
      }
    }

    void initialize()
    return () => { active = false }
  }, [workspaceId])

  useEffect(() => {
    const updateConnection = () => {
      setConnection(navigator.onLine ? 'Online' : 'Offline')
    }

    const reconnect = async () => {
      updateConnection()
      if (!navigator.onLine) return
      try {
        await syncPendingOperations(workspaceId)
        await refreshTasks()
      } catch {
        setConnection('Reconnecting')
      }
    }

    window.addEventListener('online', reconnect)
    window.addEventListener('offline', updateConnection)

    return () => {
      window.removeEventListener('online', reconnect)
      window.removeEventListener('offline', updateConnection)
    }
  }, [workspaceId])

  useEffect(() => {
    localStorage.setItem('taskflow-theme', dark ? 'dark' : 'light')
  }, [dark])

  const panel = dark
    ? 'bg-slate-800 border-slate-700 text-white'
    : 'bg-white border-slate-200 text-slate-800'

  const members = [...new Set(tasks.map(t => t.assignee).filter(Boolean))]
  const visible = tasks.filter(t =>
    t.title.toLowerCase().includes(search.toLowerCase()),
  )

  const log = (message: string) => {
    setLogs(previous => [
      `${message} • ${new Date().toLocaleString()}`,
      ...previous,
    ].slice(0, 50))
  }

  function open(task?: Task) {
    if (!canEdit) return
    setEditing(task || null)
    setStatus(task?.status || 'To Do')
    setModal(true)
  }

  function listForStatus(next: Status) {
    return lists.find(list => list.title.toLowerCase() === next.toLowerCase())
  }

  async function save(data: FormData) {
    if (!canEdit || !boardId) return

    try {
      if (editing) {
        await queueUpdateTask(workspaceId, editing, data)
        setTasks(previous => previous.map(task =>
          task.id === editing.id
            ? { ...task, ...data, version: task.version + 1 }
            : task,
        ))
        log(`Updated task: ${data.title}`)
      } else {
        const list = listForStatus(data.status)
        if (!list) throw new Error('Matching board list not found')

        const created = await queueCreateTask(workspaceId, {
          ...data,
          boardId,
          listId: list.id,
        })
        setTasks(previous => [created, ...previous])
        log(`Created task: ${data.title}`)
      }

      setModal(false)
      setEditing(null)

      if (navigator.onLine) {
        await syncPendingOperations(workspaceId)
        await refreshTasks()
      }
    } catch {
      setConnection('Sync pending')
    }
  }

  async function move(id: string, next: Status) {
    const task = tasks.find(item => item.id === id)
    const target = listForStatus(next)
    if (!canEdit || !task || !target || task.status === next) return

    try {
      await queueMoveTask(workspaceId, task, target.id, next)
      setTasks(previous => previous.map(item =>
        item.id === id
          ? { ...item, status: next, listId: target.id, version: item.version + 1 }
          : item,
      ))
      log(`Moved ${task.title} to ${next}`)

      if (navigator.onLine) {
        await syncPendingOperations(workspaceId)
        await refreshTasks()
      }
    } catch {
      setConnection('Sync pending')
    }
  }

  async function remove(id: string) {
    if (!canEdit) return
    const task = tasks.find(item => item.id === id)
    if (!task) return

    try {
      await queueDeleteTask(workspaceId, task)
      setTasks(previous => previous.filter(item => item.id !== id))
      log(`Deleted task: ${task.title}`)

      if (navigator.onLine) {
        await syncPendingOperations(workspaceId)
        await refreshTasks()
      }
    } catch {
      setConnection('Sync pending')
    }
  }

  async function logout() {
    setSidebarOpen(false)
    await onLogout()
  }

  const nav = [
    [LayoutDashboard, 'Dashboard'],
    [ClipboardList, 'My Tasks'],
    [Bell, 'Notifications'],
    [History, 'Activity Log'],
    ...(canManageMembers ? [[Users, 'Members']] : []),
    [Settings, 'Settings'],
  ] as const

  const navigation = (
    <>
      <nav className="flex flex-col gap-2">
        {nav.map(([Icon, label]) => (
          <button
            key={label}
            onClick={() => {
              setPage(label)
              setSidebarOpen(false)
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold ${
              page === label
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Icon size={20} />{label}
          </button>
        ))}
      </nav>
      <button
        onClick={logout}
        className="mt-8 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-red-300 hover:bg-red-500/10"
      >
        <LogOut size={20} />Logout
      </button>
    </>
  )

  return (
    <div className={`flex min-h-screen min-w-0 ${
      dark ? 'bg-slate-950 text-white' : 'bg-[#f5f7ff] text-slate-900'
    }`}>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto bg-[#111b30] p-4 text-white lg:flex">
        <h1 className="mb-10 px-3 text-2xl font-black">✓ TaskFlow</h1>
        {navigation}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/60"
          />
          <aside className="absolute left-0 top-0 flex h-full w-[280px] max-w-[85vw] flex-col overflow-y-auto bg-[#111b30] p-4 text-white shadow-2xl">
            <div className="mb-10 flex items-center justify-between">
              <h1 className="text-2xl font-black">✓ TaskFlow</h1>
              <button onClick={() => setSidebarOpen(false)} aria-label="Close menu">
                <X size={24} />
              </button>
            </div>
            {navigation}
          </aside>
        </div>
      )}

      <main className="min-w-0 flex-1 overflow-x-hidden p-3 sm:p-4 md:p-6">
        <header className="mb-6 flex flex-wrap items-center gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#111b30] text-white lg:hidden"
          >
            <Menu size={23} />
          </button>

          <div className={`flex min-w-0 flex-1 items-center rounded-xl border px-3 ${panel}`}>
            <Search size={19} className="shrink-0" />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search tasks..."
              className="w-full min-w-0 bg-transparent p-3 text-sm outline-none"
            />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setDark(!dark)}
              aria-label="Toggle theme"
              className={`rounded-xl border p-3 ${panel}`}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              onClick={() => setPage('Notifications')}
              aria-label="Notifications"
              className={`rounded-xl border p-3 ${panel}`}
            >
              <Bell />
            </button>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">
              {name.slice(0, 2).toUpperCase()}
            </span>
          </div>
        </header>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-400">{name} · {role}</p>
            <p className="mt-1 text-xs text-slate-400">
              Connection: {connection}
            </p>
          </div>
          {canEdit && (
            <button
              onClick={() => open()}
              disabled={!boardId || loading}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Plus size={19} />New Task
            </button>
          )}
        </div>

        {loading ? (
          <p className="py-10 text-center text-slate-400">Loading board...</p>
        ) : !boardId ? (
          <p className="py-10 text-center text-slate-400">
            No active board found in this workspace.
          </p>
        ) : (
          <>
            {page === 'Dashboard' && (
              <Dashboard tasks={visible} logs={logs} members={members} panel={panel} />
            )}
            {page === 'My Tasks' && (
              <MyTasks
                tasks={visible.filter(task =>
                  task.assignee.trim().toLowerCase() === name.trim().toLowerCase(),
                )}
                name={name}
                panel={panel}
                canEdit={canEdit}
                onEdit={open}
                onDelete={remove}
                onMove={move}
              />
            )}
            {page === 'Notifications' && <Notifications panel={panel} />}
            {page === 'Activity Log' && (
              <ActivityLog workspaceId={workspaceId} panel={panel} />
            )}
            {page === 'Members' && canManageMembers && (
              <Members workspaceId={workspaceId} role={role} />
            )}
            {page === 'Settings' && (
              <SettingsPage
                user={user}
                workspaceId={workspaceId}
                role={role}
                dark={dark}
                onToggleTheme={() => setDark(previous => !previous)}
              />
            )}
          </>
        )}

        {modal && canEdit && (
          <TaskModal
            task={editing}
            status={status}
            onClose={() => setModal(false)}
            onSave={save}
          />
        )}
      </main>
    </div>
  )
}
