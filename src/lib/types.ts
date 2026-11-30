export type Direction = 'long' | 'short'
export type TradeStatus = 'open' | 'closed'
export type TradeResult = 'win' | 'loss' | 'breakeven'
export type Session = 'london' | 'ny' | 'tokyo' | 'other'

export const SESSIONS: { value: Session; label: string }[] = [
  { value: 'london', label: 'London' },
  { value: 'ny', label: 'NY' },
  { value: 'tokyo', label: 'Tokyo' },
  { value: 'other', label: 'Other' },
]

export const TIMEFRAMES = ['M5', 'M15', 'H1', 'H4', 'D1']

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
  setupTag: string | null
  session: Session | null
  timeframe: string | null
  status: TradeStatus
  result: TradeResult | null
  exitPrice: number | null
  pnl: number | null
  rMultiple: number | null
  closedAt: string | null
}
