
import { useEffect, useMemo, useState } from 'react'
import api from './services/api'
import {
  Activity,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Filter,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react'

type Priority = 'High' | 'Medium' | 'Low'
type Status = 'To Do' | 'In Progress' | 'Done'

type Task = {
  id: string
  title: string
  description: string
  priority: Priority
  status: Status
  assignee: string
  initials: string
  dueDate: string
  label: string
}

type ApiTask = {
  id: string
  title: string
  description: string
  priority: Priority
  status: string
  assignee: string
}

const columns: Status[] = ['To Do', 'In Progress', 'Done']

const priorityStyles: Record<Priority, string> = {
  High: 'bg-red-50 text-red-600',
  Medium: 'bg-amber-50 text-amber-700',
  Low: 'bg-emerald-50 text-emerald-700',
}

const labelStyles: Record<string, string> = {
  Design: 'bg-violet-50 text-violet-700',
  Backend: 'bg-blue-50 text-blue-700',
  Frontend: 'bg-cyan-50 text-cyan-700',
  Setup: 'bg-slate-100 text-slate-600',
  General: 'bg-indigo-50 text-indigo-700',
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [backendStatus, setBackendStatus] = useState('Checking...')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newPriority, setNewPriority] = useState<Priority>('Medium')
  const [activeNav, setActiveNav] = useState('My Boards')
  const [showNotifications, setShowNotifications] = useState(false)
  const [savingTask, setSavingTask] = useState(false)

  // Backend se tasks load karna
  useEffect(() => {
    let isMounted = true

    const loadTasks = async () => {
      try {
        const healthResponse = await api.get('/health')

        if (healthResponse.data.success && isMounted) {
          setBackendStatus('Connected')
        }

        const response = await api.get<{
          success: boolean
          tasks: ApiTask[]
        }>('/tasks')

        if (!isMounted) return

        const backendTasks: Task[] = response.data.tasks.map((task) => ({
          id: String(task.id),
          title: task.title,
          description: task.description,
          priority: task.priority,
          status: task.status === 'Todo'
            ? 'To Do'
            : task.status as Status,
          assignee: task.assignee,
          initials: task.assignee
            .split(' ')
            .map((part) => part[0] || '')
            .join('')
            .toUpperCase(),
          dueDate: 'Not set',
          label: 'General',
        }))

        setTasks(backendTasks)
      } catch (error) {
        console.error('Failed to load tasks:', error)

        if (isMounted) {
          setBackendStatus('Disconnected')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadTasks()

    return () => {
      isMounted = false
    }
  }, [])

  // Search aur priority filter
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        task.description.toLowerCase().includes(search.toLowerCase())

      const matchesPriority =
        priorityFilter === 'All' || task.priority === priorityFilter

      return matchesSearch && matchesPriority
    })
  }, [tasks, search, priorityFilter])

  // Backend API se task create karna
  const addTask = async () => {
    if (!newTitle.trim() || savingTask) return

    setSavingTask(true)

    try {
      const response = await api.post('/tasks', {
        title: newTitle.trim(),
        description: 'New task added to your board.',
        priority: newPriority,
        status: 'Todo',
        assignee: 'Satyam',
      })

      const savedTask = response.data.task

      const newTask: Task = {
        id: String(savedTask.id),
        title: savedTask.title,
        description: savedTask.description,
        priority: savedTask.priority,
        status: savedTask.status === 'Todo'
          ? 'To Do'
          : savedTask.status as Status,
        assignee: savedTask.assignee,
        initials: savedTask.assignee
          .split(' ')
          .map((part: string) => part[0] || '')
          .join('')
          .toUpperCase(),
        dueDate: 'Not set',
        label: 'General',
      }

      setTasks((previous) => [newTask, ...previous])
      setNewTitle('')
      setNewPriority('Medium')
      setShowTaskForm(false)

      alert('Task created successfully!')
    } catch (error) {
      console.error('Task creation failed:', error)
      alert('Task create nahi hua. Backend connection check karo.')
    } finally {
      setSavingTask(false)
    }
  }

  // Status change (filhaal frontend only)
  const changeStatus = (id: string, status: Status) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === id ? { ...task, status } : task,
      ),
    )
  }

  // Delete task (filhaal frontend only)
  const deleteTask = (id: string) => {
    const confirmed = window.confirm('Kya aap ye task delete karna chahte hain?')

    if (confirmed) {
      setTasks((previous) =>
        previous.filter((task) => task.id !== id),
      )
    }
  }

  const countByStatus = (status: Status) =>
    tasks.filter((task) => task.status === status).length

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-800 md:flex">

      {/* SIDEBAR */}
      <aside className="flex w-full shrink-0 flex-col border-r border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-[250px]">
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
            <Zap size={22} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">TaskFlow</h1>
            <p className="text-xs text-slate-400">Workspace platform</p>
          </div>
        </div>

        <div className="mx-4 mb-6 rounded-xl border border-slate-200 p-3">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Workspace
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700">
                TW
              </div>
              <span className="text-sm font-semibold">TaskFlow Team</span>
            </div>
            <ChevronDown size={16} className="text-slate-400" />
          </div>
        </div>

        <div className="px-4">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Workspace menu
          </p>

          {[
            { name: 'Overview', icon: LayoutDashboard },
            { name: 'My Boards', icon: ClipboardList },
            { name: 'Activity', icon: Activity },
            { name: 'Team Members', icon: Users },
            { name: 'Calendar', icon: CalendarDays },
          ].map((item) => (
            <button
              key={item.name}
              onClick={() => setActiveNav(item.name)}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                activeNav === item.name
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <item.icon size={18} />
              {item.name}
              {item.name === 'My Boards' && (
                <span className="ml-auto rounded-md bg-indigo-100 px-2 py-0.5 text-xs">
                  {tasks.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="mt-auto space-y-1 border-t border-slate-100 p-4">
          <button
            onClick={() => setActiveNav('Settings')}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 hover:bg-slate-50"
          >
            <Settings size={18} /> Settings
          </button>
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 hover:bg-slate-50">
            <CircleHelp size={18} /> Help & Support
          </button>

          <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
              SD
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Satyam Dubey</p>
              <p className="text-xs text-slate-400">Workspace user</p>
            </div>
            <LogOut size={17} className="text-slate-400" />
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-w-0 flex-1">

        {/* TOPBAR */}
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-2 text-sm text-slate-400">
            <span>Workspace</span>
            <span>/</span>
            <span className="font-semibold text-slate-800">{activeNav}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-400 sm:flex">
              <Search size={14} /> Search your workspace
            </div>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
              SD
            </div>
          </div>
        </header>

        {showNotifications && (
          <div className="border-b border-indigo-100 bg-indigo-50 px-6 py-4 text-sm text-indigo-800">
            <div className="flex items-center justify-between">
              <strong>Notifications</strong>
              <button
                onClick={() => setShowNotifications(false)}
                aria-label="Close notifications"
              >
                <X size={16} />
              </button>
            </div>
            <p className="mt-2">
              Your notification panel is ready for backend integration.
            </p>
          </div>
        )}

        <div className="mx-auto max-w-[1500px] p-5 md:p-8">

          {/* PAGE TITLE */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-indigo-600">
                <Sparkles size={14} /> TEAM WORKSPACE
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                My Boards
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Organize your team's work and track every task in one place.
              </p>
            </div>

            <button
              onClick={() => setShowTaskForm(true)}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
            >
              <Plus size={18} /> Create Task
            </button>
          </div>

          {/* STATS */}
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { title: 'Total Tasks', value: tasks.length, icon: ClipboardList, color: 'bg-indigo-50 text-indigo-600' },
              { title: 'To Do', value: countByStatus('To Do'), icon: CalendarDays, color: 'bg-amber-50 text-amber-600' },
              { title: 'In Progress', value: countByStatus('In Progress'), icon: Activity, color: 'bg-blue-50 text-blue-600' },
              { title: 'Completed', value: countByStatus('Done'), icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
            ].map((stat) => (
              <div key={stat.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-500">{stat.title}</span>
                  <div className={`rounded-xl p-2.5 ${stat.color}`}>
                    <stat.icon size={20} />
                  </div>
                </div>
                <p className="mt-4 text-3xl font-bold text-slate-900">{stat.value}</p>
                <p className="mt-1 text-xs text-slate-400">Current board overview</p>
              </div>
            ))}
          </div>

          {/* BOARD TOOLBAR */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Project Board</h3>
              <p className="mt-1 text-xs text-slate-400">Manage and track your tasks</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <Search size={16} className="text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search tasks..."
                  className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-400 sm:w-48"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <Filter size={16} className="text-slate-400" />
                <select
                  value={priorityFilter}
                  onChange={(event) => setPriorityFilter(event.target.value)}
                  className="bg-transparent text-sm outline-none"
                >
                  <option value="All">All priorities</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* KANBAN COLUMNS */}
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading tasks from backend...
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
              {columns.map((column) => {
                const columnTasks = filteredTasks.filter(
                  (task) => task.status === column,
                )

                return (
                  <section key={column} className="min-w-0 rounded-2xl bg-slate-100/80 p-3">
                    <div className="mb-4 flex items-center justify-between px-1 py-2">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${
                          column === 'To Do' ? 'bg-amber-400' :
                          column === 'In Progress' ? 'bg-blue-500' : 'bg-emerald-500'
                        }`} />
                        <h4 className="text-sm font-bold text-slate-800">{column}</h4>
                        <span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-slate-500">
                          {columnTasks.length}
                        </span>
                      </div>
                      <button className="rounded-lg p-1.5 text-slate-400 hover:bg-white">
                        <MoreHorizontal size={19} />
                      </button>
                    </div>

                    <div className="space-y-3">
                      {columnTasks.map((task) => (
                        <article
                          key={task.id}
                          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                        >
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${labelStyles[task.label] || labelStyles.General}`}>
                              {task.label}
                            </span>
                            <button
                              onClick={() => deleteTask(task.id)}
                              title="Delete task"
                              className="rounded-md p-1 text-slate-300 hover:bg-red-50 hover:text-red-500"
                            >
                              <MoreHorizontal size={17} />
                            </button>
                          </div>

                          <h5 className="text-sm font-bold leading-5 text-slate-800">
                            {task.title}
                          </h5>
                          <p className="mt-2 text-xs leading-5 text-slate-500">
                            {task.description}
                          </p>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                            <span className={`rounded-md px-2 py-1 text-[10px] font-bold ${priorityStyles[task.priority]}`}>
                              {task.priority} Priority
                            </span>
                            <span className="flex items-center gap-1 text-[11px] text-slate-400">
                              <CalendarDays size={13} /> {task.dueDate}
                            </span>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
                                {task.initials}
                              </div>
                              <span className="text-xs font-medium text-slate-500">
                                {task.assignee}
                              </span>
                            </div>

                            <select
                              aria-label={`Change status of ${task.title}`}
                              value={task.status}
                              onChange={(event) =>
                                changeStatus(task.id, event.target.value as Status)
                              }
                              className="max-w-[110px] rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] text-slate-600 outline-none"
                            >
                              {columns.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </div>
                        </article>
                      ))}

                      {columnTasks.length === 0 && (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 py-8 text-center text-xs text-slate-400">
                          No tasks found
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => setShowTaskForm(true)}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-3 text-xs font-semibold text-slate-500 transition hover:border-indigo-300 hover:bg-white hover:text-indigo-600"
                    >
                      <Plus size={15} /> Add a task
                    </button>
                  </section>
                )
              })}
            </div>
          )}

          {/* FOOTER */}
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-5 text-xs text-slate-400">
            <span>TaskFlow Workspace</span>
            <span>Project management made simple.</span>
          </footer>
        </div>
      </main>

      {/* CREATE TASK PANEL */}
      {showTaskForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Create a task</h3>
                <p className="mt-1 text-xs text-slate-400">Add a new task to your board.</p>
              </div>
              <button
                onClick={() => setShowTaskForm(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Task title
            </label>
            <input
              autoFocus
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && addTask()}
              placeholder="Enter task title..."
              className="mb-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />

            <label className="mb-2 block text-xs font-semibold text-slate-600">
              Priority
            </label>
            <select
              value={newPriority}
              onChange={(event) => setNewPriority(event.target.value as Priority)}
              className="mb-6 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>

            <div className="flex gap-3">
              <button
                onClick={() => setShowTaskForm(false)}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={addTask}
                disabled={!newTitle.trim() || savingTask}
                className="flex-1 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingTask ? 'Saving...' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BACKEND CONNECTION STATUS */}
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-lg">
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            backendStatus === 'Connected'
              ? 'bg-green-500'
              : backendStatus === 'Disconnected'
                ? 'bg-red-500'
                : 'bg-yellow-500'
          }`}
        />
        <span className="font-medium text-slate-700">
          Backend: {backendStatus}
        </span>
      </div>
    </div>
  )
}

export default App
