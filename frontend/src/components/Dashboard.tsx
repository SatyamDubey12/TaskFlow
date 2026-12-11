
import {
  ClipboardList,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Users,
  CalendarDays,
  Activity,
  CircleDot,
} from 'lucide-react'
import type { Task } from '../types/task'
import './Dashboard.css'
type Props = {
  tasks: Task[]
  logs: string[]
  members: string[]
  panel: string
}

export default function Dashboard({ tasks, logs, members }: Props) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const week = new Date(today)
  week.setDate(week.getDate() + 7)

  const completed = tasks.filter(t => t.status === 'Done')
  const inProgress = tasks.filter(t => t.status === 'In Progress')
  const pending = tasks.filter(t => t.status !== 'Done')

  const overdue = pending.filter(t => {
    if (!t.dueDate) return false
    const date = new Date(t.dueDate)
    return !isNaN(date.getTime()) && date < today
  })

  const dueWeek = pending.filter(t => {
    if (!t.dueDate) return false
    const date = new Date(t.dueDate)
    return !isNaN(date.getTime()) && date >= today && date <= week
  })

  const progress = tasks.length
    ? Math.round((completed.length / tasks.length) * 100)
    : 0

  const stats = [
    {
      label: 'Total Tasks',
      value: tasks.length,
      detail: 'All workspace tasks',
      Icon: ClipboardList,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Completed',
      value: completed.length,
      detail: 'Successfully finished',
      Icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'In Progress',
      value: inProgress.length,
      detail: 'Currently active',
      Icon: Clock3,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Overdue',
      value: overdue.length,
      detail: 'Needs attention',
      Icon: AlertTriangle,
      color: 'bg-rose-50 text-rose-600',
    },
  ]

  const statuses = [
    { name: 'To Do', count: tasks.filter(t => t.status === 'To Do').length, color: 'bg-slate-400' },
    { name: 'In Progress', count: inProgress.length, color: 'bg-blue-500' },
    { name: 'Done', count: completed.length, color: 'bg-emerald-500' },
  ]

  const formatDate = (value: string) => {
    const date = new Date(value)
    return isNaN(date.getTime())
      ? value
      : date.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
  }

  const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'

  return (
    <div className="dashboard-page min-h-screen space-y-6">

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor your tasks, team progress and upcoming deadlines.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700">
          <Activity size={17} />
          Workspace Overview
        </div>
      </header>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detail, Icon, color }) => (
          <div
            key={label}
            className={`${card} transition duration-200 hover:-translate-y-1 hover:shadow-md`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <h2 className="mt-3 text-3xl font-bold text-slate-900">
                  {value}
                </h2>
              </div>
              <div className={`rounded-xl p-3 ${color}`}>
                <Icon size={24} />
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-400">{detail}</p>
          </div>
        ))}
      </section>

      {/* Progress */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className={card}>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900">Overall Progress</h3>
              <p className="mt-1 text-xs text-slate-500">
                Completed tasks across this workspace
              </p>
            </div>
            <span className="rounded-lg bg-indigo-50 px-3 py-2 text-lg font-bold text-indigo-700">
              {progress}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-6 flex items-center justify-between text-sm">
            <span className="text-slate-500">
              {completed.length} of {tasks.length} tasks completed
            </span>
            <span className="font-semibold text-emerald-600">
              {progress}% done
            </span>
          </div>
        </div>

        <div className={card}>
          <h3 className="font-semibold text-slate-900">Task Distribution</h3>
          <p className="mt-1 text-xs text-slate-500">
            Current status of all tasks
          </p>

          <div className="mt-6 space-y-5">
            {statuses.map(status => {
              const percent = tasks.length
                ? (status.count / tasks.length) * 100
                : 0

              return (
                <div key={status.name}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span className={`h-2.5 w-2.5 rounded-full ${status.color}`} />
                      {status.name}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {status.count}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${status.color}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Activity and deadlines */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className={card}>
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <Activity size={19} className="text-indigo-600" />
            Recent Activity
          </h3>

          <div className="mt-4">
            {logs.length ? logs.slice(0, 6).map((item, index) => (
              <div
                key={index}
                className="flex gap-3 border-b border-slate-100 py-3 last:border-0"
              >
                <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <CircleDot size={16} />
                </span>
                <p className="pt-1 text-sm leading-5 text-slate-600">
                  {item}
                </p>
              </div>
            )) : (
              <p className="py-8 text-center text-sm text-slate-400">
                No activity available yet.
              </p>
            )}
          </div>
        </div>

        <div className={card}>
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <CalendarDays size={19} className="text-indigo-600" />
            Upcoming Deadlines
            <span className="ml-auto rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700">
              {dueWeek.length}
            </span>
          </h3>

          <div className="mt-4">
            {dueWeek.length ? dueWeek.slice(0, 6).map(task => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {task.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {task.assignee || 'Unassigned'}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700">
                  {formatDate(task.dueDate)}
                </span>
              </div>
            )) : (
              <p className="py-8 text-center text-sm text-slate-400">
                No upcoming deadlines.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className={card}>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-slate-900">
              <Users size={19} className="text-indigo-600" />
              Team Members
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              People in your workspace
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
            {members.length} Members
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          {members.length ? members.map(member => (
            <div
              key={member}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                {member.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium text-slate-700">
                {member}
              </span>
            </div>
          )) : (
            <p className="text-sm text-slate-400">
              No team members available.
            </p>
          )}
        </div>
      </section>

    </div>
  )
}
