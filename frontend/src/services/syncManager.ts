
import api from './api'
import {
  getPendingOperations,
  removeOperation,
  updateOperationStatus,
  type OfflineOperation,
} from './offlineStore'

type SyncResult = {
  operationId: string
  status: string
  result?: unknown
  message?: string
}

type SyncResponse = {
  success: boolean
  results: SyncResult[]
}

let syncing = false

export async function syncPendingOperations(
  workspaceId: string,
): Promise<SyncResult[]> {
  if (syncing || !navigator.onLine) return []

  syncing = true
  const results: SyncResult[] = []

  try {
    const operations = await getPendingOperations(workspaceId)

    for (let i = 0; i < operations.length; i += 50) {
      if (!navigator.onLine) break

      const batch = operations.slice(i, i + 50)

      for (const operation of batch) {
        await updateOperationStatus(operation.operationId, 'SYNCING')
      }

      try {
        const response = await api.post<SyncResponse>('/sync', {
          workspaceId,
          operations: batch.map((operation: OfflineOperation) => ({
            operationId: operation.operationId,
            type: operation.type,
            payload: operation.payload,
          })),
        })

        if (!response.data.success) throw new Error('Sync failed')

        const received = response.data.results || []
        const receivedIds = new Set(received.map(item => item.operationId))

        for (const operation of batch) {
          const result = received.find(
            item => item.operationId === operation.operationId,
          )

          if (!result) {
            await updateOperationStatus(
              operation.operationId, 'PENDING',
            )
            continue
          }

          if (result.status === 'APPLIED') {
            await removeOperation(result.operationId)
          } else if (result.status === 'CONFLICT') {
            await updateOperationStatus(
              result.operationId, 'CONFLICT', result.message,
            )
          } else {
            await updateOperationStatus(
              result.operationId, 'FAILED', result.message,
            )
          }

          results.push(result)
        }

        if (receivedIds.size === 0) break
      } catch {
        for (const operation of batch) {
          await updateOperationStatus(operation.operationId, 'PENDING')
        }
        break
      }
    }

    return results
  } finally {
    syncing = false
  }
}

export function isSyncing(): boolean {
  return syncing
}
