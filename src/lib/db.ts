import { openDB, type DBSchema } from 'idb'
import type { Trade } from './types'

interface JournalDB extends DBSchema {
  trades: {
    key: string
    value: Trade
    indexes: { createdAt: string }
  }
  screenshots: {
    key: string
    value: Blob
  }
}

const dbPromise = openDB<JournalDB>('trade-journal', 2, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) {
      const store = db.createObjectStore('trades', { keyPath: 'id' })
      store.createIndex('createdAt', 'createdAt')
    }
    if (oldVersion < 2) {
      db.createObjectStore('screenshots')
    }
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
  await db.delete('screenshots', id)
}

export async function getScreenshot(tradeId: string): Promise<Blob | undefined> {
  const db = await dbPromise
  return db.get('screenshots', tradeId)
}

export async function putScreenshot(tradeId: string, blob: Blob): Promise<void> {
  const db = await dbPromise
  await db.put('screenshots', blob, tradeId)
}

export async function deleteScreenshot(tradeId: string): Promise<void> {
  const db = await dbPromise
  await db.delete('screenshots', tradeId)
}
