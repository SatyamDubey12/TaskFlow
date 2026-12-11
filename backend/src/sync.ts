
import { Router } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from './lib/prisma.js'
import { auth, type AuthRequest } from './auth.js'
import { broadcastWorkspace } from './socket.js'

const router = Router()
router.use(auth)

const roles = ['OWNER', 'ADMIN', 'MEMBER']
const types = ['CARD_CREATE', 'CARD_UPDATE', 'CARD_MOVE', 'CARD_DELETE']
const priorities = ['LOW', 'MEDIUM', 'HIGH']
const statuses = ['TODO', 'IN_PROGRESS', 'DONE']

router.post('/', async (req, res) => {
  const userId = (req as AuthRequest).user?.id
  const { workspaceId, operations } = req.body

  if (!userId || typeof workspaceId !== 'string' ||
      !Array.isArray(operations) || !operations.length ||
      operations.length > 50)
    return res.status(400).json({ message: 'Invalid sync request' })

  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  })
  if (!member || !roles.includes(member.role))
    return res.status(403).json({ message: 'Sync access denied' })

  const results = []

  for (const item of operations) {
    if (!item || typeof item.operationId !== 'string' ||
        item.operationId.length < 8 || item.operationId.length > 100 ||
        !types.includes(item.type) || !item.payload ||
        typeof item.payload !== 'object' || Array.isArray(item.payload)) {
      results.push({ operationId: item?.operationId, status: 'INVALID' })
      continue
    }

    try {
      const saved = await prisma.$transaction(async tx => {
        const old = await tx.syncOperation.findUnique({
          where: { operationId: item.operationId },
        })
        if (old) {
          if (old.userId !== userId || old.workspaceId !== workspaceId)
            throw new Error('ID_REUSED')
          return { result: old.result ? JSON.parse(old.result) : null, duplicate: true, event: null }
        }

        const d = item.payload
        let card: any
        let boardId = ''

        if (item.type === 'CARD_CREATE') {
          if (typeof d.title !== 'string' || !d.title.trim() ||
              typeof d.listId !== 'string') throw new Error('INVALID')

          const list = await tx.boardList.findFirst({
            where: { id: d.listId, archived: false, board: { workspaceId, archived: false } },
          })
          if (!list) throw new Error('NOT_FOUND')
          boardId = list.boardId

          const priority = d.priority ?? 'MEDIUM'
          const status = d.status ?? 'TODO'
          if (!priorities.includes(priority) || !statuses.includes(status))
            throw new Error('INVALID')

          const date = typeof d.dueDate === 'string' ? new Date(d.dueDate) : null
          if (date && isNaN(date.getTime())) throw new Error('INVALID')

          card = await tx.card.create({
            data: {
              title: d.title.trim(),
              description: typeof d.description === 'string' ? d.description : null,
              priority, status,
              assigneeName: typeof d.assigneeName === 'string' ? d.assigneeName : 'Unassigned',
              dueDate: date,
              position: await tx.card.count({ where: { listId: list.id } }),
              listId: list.id,
            },
          })
        } else {
          if (typeof d.cardId !== 'string' || !Number.isInteger(d.version))
            throw new Error('INVALID')

          const current = await tx.card.findFirst({
            where: { id: d.cardId, list: { board: { workspaceId } } },
            include: { list: true },
          })
          if (!current) throw new Error('NOT_FOUND')
          if (current.version !== d.version) throw new Error('CONFLICT')
          boardId = current.list.boardId

          if (item.type === 'CARD_DELETE') {
            await tx.card.delete({ where: { id: current.id } })
            card = { id: current.id, deleted: true }
          } else {
            const update: Prisma.CardUpdateManyMutationInput = {}

            if (item.type === 'CARD_UPDATE') {
              if (d.title !== undefined) {
                if (typeof d.title !== 'string' || !d.title.trim()) throw new Error('INVALID')
                update.title = d.title.trim()
              }
              if (d.description !== undefined) {
                if (typeof d.description !== 'string' && d.description !== null) throw new Error('INVALID')
                update.description = d.description
              }
              if (d.priority !== undefined) {
                if (!priorities.includes(d.priority)) throw new Error('INVALID')
                update.priority = d.priority
              }
              if (d.status !== undefined) {
                if (!statuses.includes(d.status)) throw new Error('INVALID')
                update.status = d.status
              }
              if (d.assigneeName !== undefined) {
                if (typeof d.assigneeName !== 'string') throw new Error('INVALID')
                update.assigneeName = d.assigneeName
              }
              if (d.dueDate !== undefined) {
                if (d.dueDate !== null && typeof d.dueDate !== 'string') throw new Error('INVALID')
                const date = d.dueDate ? new Date(d.dueDate) : null
                if (date && isNaN(date.getTime())) throw new Error('INVALID')
                update.dueDate = date
              }
            } else {
              if (typeof d.listId !== 'string') throw new Error('INVALID')
              const target = await tx.boardList.findFirst({
                where: { id: d.listId, archived: false, board: { workspaceId } },
              })
              if (!target) throw new Error('NOT_FOUND')
              update.listId = target.id
              if (typeof d.position === 'number' && Number.isFinite(d.position))
                update.position = d.position
              if (d.status !== undefined) {
                if (!statuses.includes(d.status)) throw new Error('INVALID')
                update.status = d.status
              }
            }

            const changed = await tx.card.updateMany({
              where: { id: current.id, version: current.version },
              data: { ...update, version: { increment: 1 } },
            })
            if (changed.count !== 1) throw new Error('CONFLICT')
            card = await tx.card.findUnique({ where: { id: current.id } })
          }
        }

        const result = { card, type: item.type }
        await tx.syncOperation.create({
          data: {
            operationId: item.operationId, type: item.type,
            payload: JSON.stringify(d), result: JSON.stringify(result),
            status: 'APPLIED', userId, workspaceId,
          },
        })
        await tx.activityLog.create({
          data: {
            action: item.type, details: 'Offline operation synced',
            workspaceId, userId,
            cardId: card?.id && !card.deleted ? card.id : null,
          },
        })
        return { result, duplicate: false, event: { boardId, action: item.type, card } }
      })

      results.push({
        operationId: item.operationId,
        status: 'APPLIED',
        result: saved.result,
        duplicate: saved.duplicate,
      })
      if (saved.event) broadcastWorkspace(workspaceId, 'board-updated', saved.event)
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      const status = message === 'CONFLICT' ? 'CONFLICT'
        : message === 'NOT_FOUND' ? 'NOT_FOUND'
        : message === 'ID_REUSED' ? 'ID_REUSED'
        : message === 'INVALID' ? 'INVALID' : 'FAILED'
      results.push({ operationId: item.operationId, status, message })
    }
  }

  return res.json({ success: true, workspaceId, results })
})

export default router
