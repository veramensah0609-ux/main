import type { Trade } from './types'
import type { DisciplineSettings } from './settings'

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

function isLocalToday(dateISO: string): boolean {
  const d = new Date(dateISO)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
}

export function netPnl(trades: Trade[]): number {
  const closed = trades.filter((t) => t.status === 'closed' && t.pnl != null)
  const grossPnl = closed.reduce((sum, t) => sum + (t.pnl ?? 0), 0)
  const totalFees = closed.reduce((sum, t) => sum + (t.fees ?? 0), 0)
  return grossPnl - totalFees
}

export function rulesFollowedPercent(trades: Trade[]): number | null {
  const answered = trades.filter((t) => t.status === 'closed' && t.followedPlan != null)
  if (answered.length === 0) return null
  const followed = answered.filter((t) => t.followedPlan === true).length
  return (followed / answered.length) * 100
}

export function brokenPlanPnl(trades: Trade[]): number {
  return trades.filter((t) => t.status === 'closed' && t.followedPlan === false).reduce((sum, t) => sum + (t.pnl ?? 0), 0)
}

export function todaysRealizedPnl(trades: Trade[]): number {
  return trades
    .filter((t) => t.status === 'closed' && t.pnl != null && t.closedAt != null && isLocalToday(t.closedAt))
    .reduce((sum, t) => sum + (t.pnl ?? 0), 0)
}

export interface LockoutState {
  locked: boolean
  reason: 'daily-loss-limit' | 'cooldown' | null
  todaysLoss: number
  dailyLossLimit: number
}

export function getLockoutState(trades: Trade[], settings: DisciplineSettings, accountSize: number): LockoutState {
  const todaysPnl = todaysRealizedPnl(trades)
  const dailyLossLimit = accountSize * (settings.dailyLossLimitPercent / 100)

  if (todaysPnl <= -dailyLossLimit && dailyLossLimit > 0) {
    return { locked: true, reason: 'daily-loss-limit', todaysLoss: -todaysPnl, dailyLossLimit }
  }

  const closed = trades
    .filter((t) => t.status === 'closed' && t.closedAt != null)
    .sort((a, b) => (b.closedAt as string).localeCompare(a.closedAt as string))
  const recent = closed.slice(0, settings.cooldownLossCount)
  const allLosses = recent.length === settings.cooldownLossCount && recent.every((t) => t.result === 'loss')
  const mostRecentIsToday = recent.length > 0 && isLocalToday(recent[0].closedAt as string)

  if (allLosses && mostRecentIsToday) {
    return { locked: true, reason: 'cooldown', todaysLoss: -todaysPnl, dailyLossLimit }
  }

  return { locked: false, reason: null, todaysLoss: -todaysPnl, dailyLossLimit }
}

export interface GraduationCheck {
  ready: boolean
  tradesOk: boolean
  avgROk: boolean
  rulesOk: boolean
  drawdownOk: boolean
  closedTrades: number
  tradesTarget: number
  avgR: number | null
  rulesFollowedPct: number | null
  rulesTarget: number
  drawdownPercent: number
  drawdownLimitPercent: number
}

// Drawdown is measured against the account size currently set in the calculator defaults,
// since trades can be logged against different hypothetical account sizes over time and
// that's the one number the user actively keeps current.
export function evaluateGraduation(trades: Trade[], stats: Stats, settings: DisciplineSettings, referenceAccountSize: number): GraduationCheck {
  const tradesOk = stats.closedTrades >= settings.graduationTradesTarget
  const avgROk = stats.avgR != null && stats.avgR > 0
  const rulesPct = rulesFollowedPercent(trades)
  const rulesOk = rulesPct != null && rulesPct >= settings.rulesFollowedTargetPercent
  const drawdownPercent = referenceAccountSize > 0 ? (stats.maxDrawdown / referenceAccountSize) * 100 : 0
  const drawdownOk = drawdownPercent <= settings.graduationDrawdownLimitPercent

  return {
    ready: tradesOk && avgROk && rulesOk && drawdownOk,
    tradesOk,
    avgROk,
    rulesOk,
    drawdownOk,
    closedTrades: stats.closedTrades,
    tradesTarget: settings.graduationTradesTarget,
    avgR: stats.avgR,
    rulesFollowedPct: rulesPct,
    rulesTarget: settings.rulesFollowedTargetPercent,
    drawdownPercent,
    drawdownLimitPercent: settings.graduationDrawdownLimitPercent,
  }
}
