
import { useState } from 'react'
import { X } from 'lucide-react'
import type { Task, Status, Priority } from '../types/task'

type Props = {
  task?: Task | null
  status: Status
  onClose: () => void
  onSave: (data: {
    title: string
    description: string
    status: Status
    priority: Priority
    assignee: string
    label: string
    dueDate: string
  }) => void
}

export default function TaskModal({
  task,
  status,
  onClose,
  onSave,
}: Props) {
  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [priority, setPriority] = useState<Priority>(
    task?.priority || 'Medium'
  )
  const [assignee, setAssignee] = useState(task?.assignee || '')
  const [label, setLabel] = useState(task?.label || 'General')
  const [dueDate, setDueDate] = useState(task?.dueDate || '')

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!title.trim()) return

    onSave({
      title: title.trim(),
      description,
      status,
      priority,
      assignee,
      label,
      dueDate,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">
            {task ? 'Edit Task' : 'Create Task'}
          </h2>
          <button type="button" onClick={onClose}>
            <X />
          </button>
        </div>

        <div>
          <label className="text-sm font-medium">Task title *</label>
          <input
            required
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Enter task title"
            className="mt-1 w-full rounded-lg border p-3"
          />
        </div>

        <div>
          <label className="text-sm font-medium">Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Describe your task"
            rows={3}
            className="mt-1 w-full rounded-lg border p-3"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">Priority</label>
            <select
              value={priority}
              onChange={e => setPriority(e.target.value as Priority)}
              className="mt-1 w-full rounded-lg border p-3"
            >
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium">Status</label>
            <select
              value={status}
              disabled
              className="mt-1 w-full rounded-lg border bg-slate-100 p-3"
            >
              <option>To Do</option>
              <option>In Progress</option>
              <option>Done</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">Assignee</label>
            <input
              value={assignee}
              onChange={e => setAssignee(e.target.value)}
              placeholder="Member name"
              className="mt-1 w-full rounded-lg border p-3"
            />
          </div>

          <div>
            <label className="text-sm font-medium">Label</label>
            <input
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="General"
              className="mt-1 w-full rounded-lg border p-3"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Due date</label>
          <input
            type="date"
            value={dueDate}
            onChange={e => setDueDate(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-5 py-2 text-white"
          >
            {task ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </div>
  )
}
