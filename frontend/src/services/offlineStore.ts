
export type OperationType =
  | 'CARD_CREATE'
  | 'CARD_UPDATE'
  | 'CARD_MOVE'
  | 'CARD_DELETE'

export type OperationStatus =
  | 'PENDING'
  | 'SYNCING'
  | 'CONFLICT'
  | 'FAILED'

export type OfflineOperation = {
  operationId: string
  workspaceId: string
  type: OperationType
  payload: Record<string, unknown>
  baseVersion?: number
  createdAt: number
  status: OperationStatus
  error?: string
}

const DB_NAME = 'taskflow-offline'
const STORE_NAME = 'operations'
const DB_VERSION = 1

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'operationId',
        })
        store.createIndex('workspaceId', 'workspaceId')
        store.createIndex('createdAt', 'createdAt')
      }
    }

    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      resolve(db)
    }

    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Database is blocked'))
  })
}

export async function enqueueOperation(
  operation: OfflineOperation,
): Promise<void> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(operation)

    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
    tx.onabort = () => {
      db.close()
      reject(tx.error)
    }
  })
}

export async function getPendingOperations(
  workspaceId: string,
): Promise<OfflineOperation[]> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const index = tx.objectStore(STORE_NAME).index('workspaceId')
    const request = index.getAll(workspaceId)

    request.onsuccess = () => {
      const items = request.result as OfflineOperation[]
      resolve(items
        .filter(item => item.status === 'PENDING')
        .sort((a, b) => a.createdAt - b.createdAt))
    }

    request.onerror = () => reject(request.error)
    tx.oncomplete = () => db.close()
    tx.onerror = () => db.close()
  })
}

export async function updateOperationStatus(
  operationId: string,
  status: OperationStatus,
  error?: string,
): Promise<void> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get(operationId)

    request.onsuccess = () => {
      if (request.result) {
        store.put({ ...request.result, status, error })
      }
    }

    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
  })
}

export async function removeOperation(
  operationId: string,
): Promise<void> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(operationId)

    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
  })
}
