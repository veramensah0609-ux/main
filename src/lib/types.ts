export type Direction = 'long' | 'short'
export type TradeStatus = 'open' | 'closed'
export type TradeResult = 'win' | 'loss' | 'breakeven'

export interface ChecklistAnswers {
  trendChecked: boolean
  stopSet: boolean
  noNewsSoon: boolean
}

export interface Trade {
  id: string
  createdAt: string
  market: string
  direction: Direction
  accountSize: number
  riskPercent: number
  entry: number
  stop: number
  target: number
  shares: number
  dollarRisk: number
  note: string
  checklist: ChecklistAnswers
  status: TradeStatus
  result: TradeResult | null
  exitPrice: number | null
  pnl: number | null
  rMultiple: number | null
  closedAt: string | null
}
