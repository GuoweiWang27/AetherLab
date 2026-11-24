export interface SavedScene {
  id: string
  name: string
  updated: string
  text: string
}

const fallbackKey = 'aetherlab-scenes-v1'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('aetherlab', 1)
    request.onupgradeneeded = () => { request.result.createObjectStore('scenes', { keyPath: 'id' }) }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('存档数据库被其他页面占用。'))
  })
}

async function transact<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction('scenes', mode)
      const request = run(transaction.objectStore('scenes'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
      transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export async function sceneLibrary() {
  try {
    const database = await openDatabase()
    database.close()
    return {
      list: () => transact<SavedScene[]>('readonly', (store) => store.getAll()),
      save: async (entry: SavedScene) => { await transact('readwrite', (store) => store.put(entry)) },
      remove: async (id: string) => { await transact('readwrite', (store) => store.delete(id)) },
    }
  } catch {
    const list = () => JSON.parse(localStorage.getItem(fallbackKey) ?? '[]') as SavedScene[]
    return {
      list: async () => list(),
      save: async (entry: SavedScene) => { localStorage.setItem(fallbackKey, JSON.stringify([...list().filter((item) => item.id !== entry.id), entry])) },
      remove: async (id: string) => { localStorage.setItem(fallbackKey, JSON.stringify(list().filter((item) => item.id !== id))) },
    }
  }
}
