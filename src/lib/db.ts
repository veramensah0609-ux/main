import { openDB, type DBSchema } from 'idb'
import type { Trade } from './types'

interface JournalDB extends DBSchema {
  trades: {
    key: string
    value: Trade
    indexes: { createdAt: string }
  }
}

const dbPromise = openDB<JournalDB>('trade-journal', 1, {
  upgrade(db) {
    const store = db.createObjectStore('trades', { keyPath: 'id' })
    store.createIndex('createdAt', 'createdAt')
  },
})

export async function getAllTrades(): Promise<Trade[]> {
  const db = await dbPromise
  const trades = await db.getAll('trades')
  return trades.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function putTrade(trade: Trade): Promise<void> {
  const db = await dbPromise
  await db.put('trades', trade)
}

export async function deleteTrade(id: string): Promise<void> {
  const db = await dbPromise
  await db.delete('trades', id)
}
