const BASE = 'https://financialmodelingprep.com/stable'

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export type FetchResult<T> = { ok: true; data: T } | { ok: false; reason: string }

async function get(path: string, apiKey: string): Promise<FetchResult<unknown>> {
  if (!apiKey.trim()) return { ok: false, reason: 'No API key saved — add one in Settings and tap Save.' }
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { headers: { apikey: apiKey } })
  } catch {
    return { ok: false, reason: "Network error — couldn't reach the API. Check your connection." }
  }

  let body: unknown
  try {
    body = await res.json()
  } catch {
    return { ok: false, reason: `Unexpected response (HTTP ${res.status}).` }
  }

  if (body && typeof body === 'object' && 'Error Message' in body) {
    return { ok: false, reason: String((body as { 'Error Message': unknown })['Error Message']) }
  }
  if (!res.ok) {
    return { ok: false, reason: `Request failed (HTTP ${res.status}).` }
  }
  return { ok: true, data: body }
}

export interface LiveQuote {
  symbol: string
  price: number
}

export async function fetchQuote(symbol: string, apiKey: string): Promise<FetchResult<LiveQuote>> {
  const result = await get(`/quote?symbol=${encodeURIComponent(symbol)}`, apiKey)
  if (!result.ok) return result
  const data = result.data
  if (!Array.isArray(data) || data.length === 0 || typeof data[0].price !== 'number') {
    return { ok: false, reason: `No quote found for "${symbol}" — check the symbol.` }
  }
  return { ok: true, data: { symbol: data[0].symbol, price: data[0].price } }
}

export interface HistoricalBar {
  date: string
  open: number
  high: number
  low: number
  close: number
}

export async function fetchHistoricalBars(symbol: string, apiKey: string, days = 30): Promise<FetchResult<HistoricalBar[]>> {
  const to = new Date()
  const from = new Date(to.getTime() - days * 24 * 3600 * 1000)
  const result = await get(
    `/historical-price-eod/full?symbol=${encodeURIComponent(symbol)}&from=${fmtDate(from)}&to=${fmtDate(to)}`,
    apiKey,
  )
  if (!result.ok) return result
  const data = result.data
  if (!Array.isArray(data)) return { ok: false, reason: `No price history found for "${symbol}".` }
  const bars = data
    .filter(
      (d): d is { date: string; open: number; high: number; low: number; close: number } =>
        typeof d?.high === 'number' && typeof d?.low === 'number' && typeof d?.open === 'number',
    )
    .map((d) => ({ date: d.date, open: d.open, high: d.high, low: d.low, close: d.close }))
  return { ok: true, data: bars.sort((a, b) => a.date.localeCompare(b.date)) }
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

export async function fetchUpcomingEarnings(symbol: string, apiKey: string, daysAhead = 14): Promise<FetchResult<UpcomingEarnings | null>> {
  const from = new Date()
  const to = new Date(from.getTime() + daysAhead * 24 * 3600 * 1000)
  const result = await get(`/earnings-calendar?from=${fmtDate(from)}&to=${fmtDate(to)}`, apiKey)
  if (!result.ok) return result
  const data = result.data
  if (!Array.isArray(data)) return { ok: true, data: null }
  const match = data.find((e) => typeof e?.symbol === 'string' && e.symbol.toUpperCase() === symbol.toUpperCase())
  if (!match) return { ok: true, data: null }
  const daysAway = Math.round((new Date(match.date).getTime() - from.getTime()) / (24 * 3600 * 1000))
  return { ok: true, data: { symbol: match.symbol, date: match.date, daysAway } }
}
