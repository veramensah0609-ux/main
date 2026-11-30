import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Trade } from '../lib/types'
import { deleteTrade, getAllTrades, putTrade } from '../lib/db'

interface TradesContextValue {
  trades: Trade[]
  loading: boolean
  addTrade: (trade: Trade) => Promise<void>
  updateTrade: (trade: Trade) => Promise<void>
  removeTrade: (id: string) => Promise<void>
}

const TradesContext = createContext<TradesContextValue | null>(null)

export function TradesProvider({ children }: { children: ReactNode }) {
  const [trades, setTrades] = useState<Trade[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAllTrades().then((t) => {
      setTrades(t)
      setLoading(false)
    })
  }, [])

  async function addTrade(trade: Trade) {
    await putTrade(trade)
    setTrades((prev) => [trade, ...prev])
  }

  async function updateTrade(trade: Trade) {
    await putTrade(trade)
    setTrades((prev) => prev.map((t) => (t.id === trade.id ? trade : t)))
  }

  async function removeTrade(id: string) {
    await deleteTrade(id)
    setTrades((prev) => prev.filter((t) => t.id !== id))
  }

  return <TradesContext.Provider value={{ trades, loading, addTrade, updateTrade, removeTrade }}>{children}</TradesContext.Provider>
}

export function useTrades(): TradesContextValue {
  const ctx = useContext(TradesContext)
  if (!ctx) throw new Error('useTrades must be used within TradesProvider')
  return ctx
}
