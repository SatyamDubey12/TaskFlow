
import api from './api'
import { enqueueOperation } from './offlineStore'
import type { Task, Status, Priority } from '../types/task'

type Card = {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  assigneeName: string
  dueDate: string | null
  version: number
  position: number
  listId: string
  labels?: { label: { name: string } }[]
  comments?: { content: string }[]
}

type Board = {
  id: string
  archived: boolean
  lists: {
    id: string
    title: string
    archived: boolean
    cards: Card[]
  }[]
}

const toStatus = (value: string): Status => ({
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
  TODO: 'To Do',
}[value] || 'To Do') as Status

const toPriority = (value: string): Priority => ({
  HIGH: 'High',
  LOW: 'Low',
  MEDIUM: 'Medium',
}[value] || 'Medium') as Priority

export function mapCard(card: Card, boardId: string): Task {
  return {
    id: card.id,
    boardId,
    listId: card.listId,
    title: card.title,
    description: card.description || '',
    status: toStatus(card.status),
    priority: toPriority(card.priority),
    assignee: card.assigneeName || 'Unassigned',
    label: card.labels?.[0]?.label.name || '',
    dueDate: card.dueDate?.slice(0, 10) || '',
    comments: card.comments?.map(item => item.content) || [],
    checklist: [],
    version: card.version,
    position: card.position,
  }
}

export async function loadBoardTasks(workspaceId: string) {
  const response = await api.get(`/boards/workspace/${workspaceId}`)
  const boards = (response.data.boards || []) as Board[]
  const board = boards.find(item => !item.archived)

  if (!board) return { boardId: '', tasks: [], lists: [] }

  const lists = board.lists.filter(item => !item.archived)
  const tasks = lists.flatMap(list =>
    list.cards.map(card => mapCard(card, board.id)),
  )

  return { boardId: board.id, tasks, lists }
}

export function statusToBackend(status: Status) {
  return {
    'To Do': 'TODO',
    'In Progress': 'IN_PROGRESS',
    Done: 'DONE',
  }[status]
}

export function priorityToBackend(priority: Priority) {
  return priority.toUpperCase()
}

async function queueOperation(
  workspaceId: string,
  type: 'CARD_CREATE' | 'CARD_UPDATE' | 'CARD_MOVE' | 'CARD_DELETE',
  payload: Record<string, unknown>,
) {
  await enqueueOperation({
    operationId: crypto.randomUUID(),
    workspaceId,
    type,
    payload,
    createdAt: Date.now(),
    status: 'PENDING',
  })
}

export async function queueCreateTask(
  workspaceId: string,
  task: Omit<Task, 'id' | 'comments' | 'checklist' | 'version' | 'position'>,
): Promise<Task> {
  const id = `temp-${crypto.randomUUID()}`
  await queueOperation(workspaceId, 'CARD_CREATE', {
    title: task.title,
    description: task.description,
    listId: task.listId,
    status: statusToBackend(task.status),
    priority: priorityToBackend(task.priority),
    assigneeName: task.assignee,
    dueDate: task.dueDate || null,
  })

  return {
    ...task,
    id,
    comments: [],
    checklist: [],
    version: 0,
    position: Date.now(),
  }
}

export async function queueUpdateTask(
  workspaceId: string,
  task: Task,
  data: Partial<Task>,
) {
  await queueOperation(workspaceId, 'CARD_UPDATE', {
    cardId: task.id,
    version: task.version,
    ...(data.title !== undefined && { title: data.title }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.priority !== undefined && {
      priority: priorityToBackend(data.priority),
    }),
    ...(data.status !== undefined && {
      status: statusToBackend(data.status),
    }),
    ...(data.assignee !== undefined && { assigneeName: data.assignee }),
    ...(data.dueDate !== undefined && { dueDate: data.dueDate || null }),
  })
}

export async function queueMoveTask(
  workspaceId: string,
  task: Task,
  listId: string,
  status: Status,
) {
  await queueOperation(workspaceId, 'CARD_MOVE', {
    cardId: task.id,
    version: task.version,
    listId,
    position: Date.now(),
    status: statusToBackend(status),
  })
}

export async function queueDeleteTask(workspaceId: string, task: Task) {
  await queueOperation(workspaceId, 'CARD_DELETE', {
    cardId: task.id,
    version: task.version,
  })
}
