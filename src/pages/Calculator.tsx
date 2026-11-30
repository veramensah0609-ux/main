import { useEffect, useState } from 'react'
import type { Direction } from '../lib/types'
import { calcPositionSize } from '../lib/calc'
import { loadDefaults, loadDisciplineSettings, loadFmpApiKey, saveDefaults } from '../lib/settings'
import { computeATR, fetchHistoricalBars, fetchQuote, fetchUpcomingEarnings, type UpcomingEarnings } from '../lib/marketData'
import { Card, Field, PageHeader, inputCls } from '../components/shared'

export default function Calculator() {
  const defaults = loadDefaults()
  const discipline = loadDisciplineSettings()
  const apiKey = loadFmpApiKey()

  const [market, setMarket] = useState('')
  const [accountSize, setAccountSize] = useState(String(defaults.accountSize))
  const [riskPercent, setRiskPercent] = useState(String(defaults.riskPercent))
  const [rewardMultiple, setRewardMultiple] = useState(String(defaults.rewardMultiple))
  const [direction, setDirection] = useState<Direction>('long')
  const [entry, setEntry] = useState('')
  const [stop, setStop] = useState('')

  const [showStopHelper, setShowStopHelper] = useState(false)
  const [atrValue, setAtrValue] = useState('')
  const [atrMultiplier, setAtrMultiplier] = useState(String(discipline.atrMultiplier))

  const [liveStatus, setLiveStatus] = useState<'idle' | 'loading' | 'error' | 'done'>('idle')
  const [livePrice, setLivePrice] = useState<number | null>(null)
  const [liveAtr, setLiveAtr] = useState<number | null>(null)
  const [liveEarnings, setLiveEarnings] = useState<UpcomingEarnings | null>(null)

  useEffect(() => {
    const acc = Number(accountSize)
    const risk = Number(riskPercent)
    const reward = Number(rewardMultiple)
    if (acc > 0 && risk > 0 && reward > 0) saveDefaults({ accountSize: acc, riskPercent: risk, rewardMultiple: reward })
  }, [accountSize, riskPercent, rewardMultiple])

  const result = calcPositionSize({
    accountSize: Number(accountSize),
    riskPercent: Number(riskPercent),
    rewardMultiple: Number(rewardMultiple) || 2,
    entry: Number(entry),
    stop: Number(stop),
    direction,
  })

  const atrSuggestedStop =
    entry && atrValue && Number(atrValue) > 0
      ? direction === 'long'
        ? Number(entry) - Number(atrValue) * (Number(atrMultiplier) || 1.5)
        : Number(entry) + Number(atrValue) * (Number(atrMultiplier) || 1.5)
      : null

  async function handleCheckLiveData() {
    if (!market.trim() || !apiKey.trim()) return
    setLiveStatus('loading')
    setLivePrice(null)
    setLiveAtr(null)
    setLiveEarnings(null)

    const [quote, bars, earnings] = await Promise.all([
      fetchQuote(market.trim(), apiKey),
      fetchHistoricalBars(market.trim(), apiKey),
      fetchUpcomingEarnings(market.trim(), apiKey, discipline.earningsWarningDays + 1),
    ])

    if (!quote && !bars) {
      setLiveStatus('error')
      return
    }

    if (quote) setLivePrice(quote.price)
    if (bars) setLiveAtr(computeATR(bars))
    if (earnings && earnings.daysAway <= discipline.earningsWarningDays) setLiveEarnings(earnings)
    setLiveStatus('done')
  }

  return (
    <div>
      <PageHeader title="Calculator" subtitle="Position size from your risk, not a guess" />
      <div className="px-4 space-y-4">
        <Card className="p-4">
          <Field label="Market / symbol (optional)">
            <input className={inputCls} value={market} onChange={(e) => setMarket(e.target.value)} placeholder="e.g. EURUSD, AAPL" />
          </Field>

          {apiKey.trim() ? (
            <div className="mt-2">
              <button
                type="button"
                onClick={handleCheckLiveData}
                disabled={!market.trim() || liveStatus === 'loading'}
                className="text-xs font-medium opacity-50 underline underline-offset-2 disabled:opacity-20"
              >
                {liveStatus === 'loading' ? 'Checking…' : 'Check live price, volatility & earnings'}
              </button>

              {liveStatus === 'error' && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                  Couldn't fetch data for "{market.trim()}" — check the symbol or your API key in Settings.
                </p>
              )}

              {liveStatus === 'done' && (
                <div className="mt-2 rounded-xl bg-black/5 dark:bg-white/10 p-3 space-y-2 text-sm">
                  {livePrice != null && (
                    <div className="flex items-center justify-between">
                      <span>
                        Current price: <span className="font-bold tabular-nums">{livePrice}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setEntry(String(livePrice))}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      >
                        Use as entry
                      </button>
                    </div>
                  )}
                  {liveAtr != null && (
                    <div className="flex items-center justify-between">
                      <span>
                        Recent volatility (14d ATR): <span className="font-bold tabular-nums">{liveAtr.toFixed(4)}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAtrValue(String(liveAtr))
                          setShowStopHelper(true)
                        }}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      >
                        Use for stop
                      </button>
                    </div>
                  )}
                  {liveEarnings && (
                    <p className="viz-root text-xs font-medium" style={{ color: 'var(--status-critical)' }}>
                      ⚠ Earnings for {liveEarnings.symbol} in {liveEarnings.daysAway} day{liveEarnings.daysAway === 1 ? '' : 's'} (
                      {liveEarnings.date}) — consider waiting.
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs opacity-40 mt-2">
              Add a free API key in Settings to check live price, volatility, and upcoming earnings for a symbol.
            </p>
          )}

          <div className="flex rounded-xl bg-black/5 dark:bg-white/10 p-1 my-4">
            {(['long', 'short'] as Direction[]).map((d) => (
              <button
                key={d}
                onClick={() => setDirection(d)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold capitalize transition ${
                  direction === d ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900' : 'opacity-50'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Account size ($)">
              <input className={inputCls} type="number" inputMode="decimal" value={accountSize} onChange={(e) => setAccountSize(e.target.value)} />
            </Field>
            <Field label="Risk per trade (%)">
              <input className={inputCls} type="number" inputMode="decimal" value={riskPercent} onChange={(e) => setRiskPercent(e.target.value)} />
            </Field>
            <Field label="Entry price">
              <input className={inputCls} type="number" inputMode="decimal" value={entry} onChange={(e) => setEntry(e.target.value)} />
            </Field>
            <Field label="Stop price">
              <input className={inputCls} type="number" inputMode="decimal" value={stop} onChange={(e) => setStop(e.target.value)} />
            </Field>
            <Field label="Reward multiple (R)">
              <input className={inputCls} type="number" inputMode="decimal" value={rewardMultiple} onChange={(e) => setRewardMultiple(e.target.value)} />
            </Field>
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowStopHelper((v) => !v)}
              className="text-xs font-medium opacity-50 underline underline-offset-2"
            >
              {showStopHelper ? 'Hide' : '+'} Suggest stop (volatility-based)
            </button>
            {showStopHelper && (
              <div className="mt-3 rounded-xl bg-black/5 dark:bg-white/10 p-3 space-y-3">
                <p className="text-xs opacity-50">
                  Suggested — verify against your own chart. Not a substitute for a real invalidation point.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Recent range / ATR">
                    <input className={inputCls} type="number" inputMode="decimal" value={atrValue} onChange={(e) => setAtrValue(e.target.value)} />
                  </Field>
                  <Field label="Multiplier">
                    <input
                      className={inputCls}
                      type="number"
                      inputMode="decimal"
                      value={atrMultiplier}
                      onChange={(e) => setAtrMultiplier(e.target.value)}
                    />
                  </Field>
                </div>
                {atrSuggestedStop != null ? (
                  <div className="flex items-center justify-between">
                    <span className="text-sm">
                      Suggested stop: <span className="font-bold tabular-nums">{atrSuggestedStop.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStop(String(atrSuggestedStop))}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                    >
                      Use this stop
                    </button>
                  </div>
                ) : (
                  <p className="text-xs opacity-50">Enter an entry price above and a range/ATR value to see a suggestion.</p>
                )}
              </div>
            )}
          </div>
        </Card>

        {!result.valid && result.error && (
          <Card className="p-4 border-amber-500/30 bg-amber-500/5">
            <p className="text-sm text-amber-600 dark:text-amber-400">{result.error}</p>
          </Card>
        )}

        {result.valid && (
          <Card className="p-4 space-y-3">
            <Row label="Shares / units to trade" value={result.shares.toLocaleString()} big />
            <Row label="Dollar risk at this size" value={`$${(result.shares * result.perUnitRisk).toFixed(2)}`} />
            <Row label={`Take profit (${rewardMultiple || 2}:1)`} value={result.target.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')} />
            <Row label="Potential profit at target" value={`$${result.potentialProfit.toFixed(2)}`} tone="green" />
          </Card>
        )}
      </div>
    </div>
  )
}

function Row({ label, value, big, tone }: { label: string; value: string; big?: boolean; tone?: 'green' }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm opacity-50">{label}</span>
      <span
        className={`font-bold tabular-nums ${big ? 'text-2xl' : 'text-base'} ${tone === 'green' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
      >
        {value}
      </span>
    </div>
  )
}
