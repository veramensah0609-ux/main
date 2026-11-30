import type { Trade } from './types'

export interface EquityPoint {
  tradeId: string
  date: string
  pnl: number
  cumulative: number
}

export interface Stats {
  totalTrades: number
  closedTrades: number
  openTrades: number
  wins: number
  losses: number
  breakevens: number
  winRate: number | null
  avgWin: number | null
  avgLoss: number | null
  profitFactor: number | null
  avgR: number | null
  totalPnl: number
  maxDrawdown: number
  equityCurve: EquityPoint[]
}

export function computeStats(trades: Trade[]): Stats {
  const closed = trades.filter((t) => t.status === 'closed' && t.pnl != null).sort((a, b) => (a.closedAt ?? '').localeCompare(b.closedAt ?? ''))

  const wins = closed.filter((t) => t.result === 'win')
  const losses = closed.filter((t) => t.result === 'loss')
  const breakevens = closed.filter((t) => t.result === 'breakeven')

  const grossWin = wins.reduce((sum, t) => sum + (t.pnl ?? 0), 0)
  const grossLoss = Math.abs(losses.reduce((sum, t) => sum + (t.pnl ?? 0), 0))

  const rValues = closed.filter((t) => t.rMultiple != null).map((t) => t.rMultiple as number)

  let cumulative = 0
  let peak = 0
  let maxDrawdown = 0
  const equityCurve: EquityPoint[] = closed.map((t) => {
    cumulative += t.pnl ?? 0
    peak = Math.max(peak, cumulative)
    maxDrawdown = Math.max(maxDrawdown, peak - cumulative)
    return { tradeId: t.id, date: t.closedAt ?? t.createdAt, pnl: t.pnl ?? 0, cumulative }
  })

  return {
    totalTrades: trades.length,
    closedTrades: closed.length,
    openTrades: trades.length - closed.length,
    wins: wins.length,
    losses: losses.length,
    breakevens: breakevens.length,
    winRate: closed.length > 0 ? (wins.length / closed.length) * 100 : null,
    avgWin: wins.length > 0 ? grossWin / wins.length : null,
    avgLoss: losses.length > 0 ? grossLoss / losses.length : null,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : null,
    avgR: rValues.length > 0 ? rValues.reduce((a, b) => a + b, 0) / rValues.length : null,
    totalPnl: cumulative,
    maxDrawdown,
    equityCurve,
  }
}

export interface GroupBreakdown {
  key: string
  count: number
  wins: number
  winRate: number | null
  avgR: number | null
}

export function breakdownBy(trades: Trade[], keyFn: (t: Trade) => string | null | undefined): GroupBreakdown[] {
  const closed = trades.filter((t) => t.status === 'closed')
  const groups = new Map<string, Trade[]>()

  for (const t of closed) {
    const key = keyFn(t)
    if (!key) continue
    const list = groups.get(key) ?? []
    list.push(t)
    groups.set(key, list)
  }

  return Array.from(groups.entries())
    .map(([key, group]) => {
      const wins = group.filter((t) => t.result === 'win').length
      const rValues = group.filter((t) => t.rMultiple != null).map((t) => t.rMultiple as number)
      return {
        key,
        count: group.length,
        wins,
        winRate: (wins / group.length) * 100,
        avgR: rValues.length > 0 ? rValues.reduce((a, b) => a + b, 0) / rValues.length : null,
      }
    })
    .sort((a, b) => b.count - a.count)
}
