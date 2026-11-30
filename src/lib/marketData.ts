const BASE = 'https://financialmodelingprep.com/stable'

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

async function get(path: string, apiKey: string): Promise<unknown | null> {
  if (!apiKey.trim()) return null
  try {
    const res = await fetch(`${BASE}${path}`, { headers: { apikey: apiKey } })
    if (!res.ok) return null
    const data = await res.json()
    if (data && typeof data === 'object' && 'Error Message' in data) return null
    return data
  } catch {
    return null
  }
}

export interface LiveQuote {
  symbol: string
  price: number
}

export async function fetchQuote(symbol: string, apiKey: string): Promise<LiveQuote | null> {
  const data = await get(`/quote?symbol=${encodeURIComponent(symbol)}`, apiKey)
  if (!Array.isArray(data) || data.length === 0 || typeof data[0].price !== 'number') return null
  return { symbol: data[0].symbol, price: data[0].price }
}

export interface HistoricalBar {
  date: string
  high: number
  low: number
  close: number
}

export async function fetchHistoricalBars(symbol: string, apiKey: string, days = 30): Promise<HistoricalBar[] | null> {
  const to = new Date()
  const from = new Date(to.getTime() - days * 24 * 3600 * 1000)
  const data = await get(
    `/historical-price-eod/full?symbol=${encodeURIComponent(symbol)}&from=${fmtDate(from)}&to=${fmtDate(to)}`,
    apiKey,
  )
  if (!Array.isArray(data)) return null
  const bars = data
    .filter((d): d is { date: string; high: number; low: number; close: number } => typeof d?.high === 'number' && typeof d?.low === 'number')
    .map((d) => ({ date: d.date, high: d.high, low: d.low, close: d.close }))
  return bars.sort((a, b) => a.date.localeCompare(b.date))
}

export function computeATR(bars: HistoricalBar[], period = 14): number | null {
  if (bars.length < 2) return null
  const trueRanges: number[] = []
  for (let i = 1; i < bars.length; i++) {
    const prevClose = bars[i - 1].close
    const { high, low } = bars[i]
    trueRanges.push(Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose)))
  }
  const recent = trueRanges.slice(-period)
  if (recent.length === 0) return null
  return recent.reduce((a, b) => a + b, 0) / recent.length
}

export interface UpcomingEarnings {
  symbol: string
  date: string
  daysAway: number
}

export async function fetchUpcomingEarnings(symbol: string, apiKey: string, daysAhead = 14): Promise<UpcomingEarnings | null> {
  const from = new Date()
  const to = new Date(from.getTime() + daysAhead * 24 * 3600 * 1000)
  const data = await get(`/earnings-calendar?from=${fmtDate(from)}&to=${fmtDate(to)}`, apiKey)
  if (!Array.isArray(data)) return null
  const match = data.find((e) => typeof e?.symbol === 'string' && e.symbol.toUpperCase() === symbol.toUpperCase())
  if (!match) return null
  const daysAway = Math.round((new Date(match.date).getTime() - from.getTime()) / (24 * 3600 * 1000))
  return { symbol: match.symbol, date: match.date, daysAway }
}
