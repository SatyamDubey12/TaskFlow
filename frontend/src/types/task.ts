
export type Status = 'To Do' | 'In Progress' | 'Done'

export type Priority = 'High' | 'Medium' | 'Low'

export type Task = {
  id: string
  boardId?: string
  listId: string
  title: string
  description: string
  status: Status
  priority: Priority
  assignee: string
  label: string
  dueDate: string
  comments: string[]
  checklist: string[]
  version: number
  position: number
}

export type WorkspaceRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MEMBER'
  | 'VIEWER'

export type BoardMember = {
  id: string
  name: string
  email: string
  role: WorkspaceRole
}

export type ActivityItem = {
  id: string
  action: string
  user: string
  createdAt: string
}

export type NotificationItem = {
  id: string
  title: string
  message: string
  read: boolean
  createdAt: string
}

export const columns: Status[] = [
  'To Do',
  'In Progress',
  'Done',
]

export const priorities: Priority[] = [
  'High',
  'Medium',
  'Low',
]
