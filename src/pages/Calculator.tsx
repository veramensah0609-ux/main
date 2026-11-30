import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Direction } from '../lib/types'
import { calcPositionSize } from '../lib/calc'
import { loadDefaults, loadDisciplineSettings, loadFmpApiKey, saveDefaults } from '../lib/settings'
import { computeATR, fetchHistoricalBars, fetchQuote, fetchUpcomingEarnings, type HistoricalBar, type UpcomingEarnings } from '../lib/marketData'
import { Card, Field, PageHeader, inputCls } from '../components/shared'
import PriceChart from '../components/PriceChart'

function cleanNumber(n: number): string {
  return n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')
}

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
  const [liveError, setLiveError] = useState('')
  const [livePrice, setLivePrice] = useState<number | null>(null)
  const [liveAtr, setLiveAtr] = useState<number | null>(null)
  const [liveBars, setLiveBars] = useState<HistoricalBar[] | null>(null)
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
    setLiveError('')
    setLivePrice(null)
    setLiveAtr(null)
    setLiveBars(null)
    setLiveEarnings(null)

    const [quote, bars, earnings] = await Promise.all([
      fetchQuote(market.trim(), apiKey),
      fetchHistoricalBars(market.trim(), apiKey),
      fetchUpcomingEarnings(market.trim(), apiKey, discipline.earningsWarningDays + 1),
    ])

    if (!quote.ok && !bars.ok) {
      setLiveStatus('error')
      setLiveError(quote.reason)
      return
    }

    if (quote.ok) setLivePrice(quote.data.price)
    if (bars.ok) {
      setLiveAtr(computeATR(bars.data))
      setLiveBars(bars.data)
    }
    if (earnings.ok && earnings.data && earnings.data.daysAway <= discipline.earningsWarningDays) setLiveEarnings(earnings.data)
    setLiveStatus('done')
  }

  return (
    <div>
      <PageHeader
        title="Calculator"
        subtitle="Plug in your numbers — this tells you how much to buy, and what you stand to win or lose"
        right={
          <Link to="/glossary" className="text-xs font-semibold underline underline-offset-2 opacity-70 pt-1.5">
            Glossary
          </Link>
        }
      />
      <div className="px-4 space-y-4">
        <Card className="p-4 space-y-4">
          <h2 className="text-sm font-bold">1. What are you willing to lose?</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Account size ($)">
              <input className={inputCls} type="number" inputMode="decimal" value={accountSize} onChange={(e) => setAccountSize(e.target.value)} />
              <p className="text-xs opacity-40 mt-1">Your total trading balance.</p>
            </Field>
            <Field label="Risk per trade (%)">
              <input className={inputCls} type="number" inputMode="decimal" value={riskPercent} onChange={(e) => setRiskPercent(e.target.value)} />
              <p className="text-xs opacity-40 mt-1">
                The most you're willing to lose on this <em>one</em> trade if it goes wrong. 1% is a common, conservative choice.
              </p>
            </Field>
          </div>
        </Card>

        <Card className="p-4 space-y-4">
          <h2 className="text-sm font-bold">2. Where's your entry and stop-loss?</h2>
          <p className="text-xs opacity-50">
            Your <strong>stop-loss</strong> is the price where you admit the trade was wrong and get out. It should sit just past a
            real level on your chart — a recent low/high, a support or resistance line — not a round number you picked at random.
            This app can't read your chart for you, but the helper below gives you a data-based starting point to check your own
            level against.
          </p>

          <Field label="Market / symbol (optional, for live data below)">
            <input className={inputCls} value={market} onChange={(e) => setMarket(e.target.value)} placeholder="e.g. EURUSD, AAPL" />
          </Field>

          {apiKey.trim() ? (
            <div>
              <button
                type="button"
                onClick={handleCheckLiveData}
                disabled={!market.trim() || liveStatus === 'loading'}
                className="text-xs font-medium underline underline-offset-2 disabled:opacity-20"
              >
                {liveStatus === 'loading' ? 'Checking…' : "Get this symbol's live price & typical daily move"}
              </button>

              {liveStatus === 'error' && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">{liveError}</p>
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
                        Typical daily move (14-day average): <span className="font-bold tabular-nums">{liveAtr.toFixed(4)}</span>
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
                      {liveEarnings.date}) — expect a bigger-than-usual move, consider waiting.
                    </p>
                  )}
                </div>
              )}

              {liveBars && liveBars.length > 0 && (
                <div className="mt-3 rounded-xl bg-black/5 dark:bg-white/10 p-3">
                  <PriceChart
                    bars={liveBars}
                    entry={Number(entry) || undefined}
                    stop={Number(stop) || undefined}
                    target={result.valid ? result.target : undefined}
                    direction={direction}
                  />
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs opacity-40">
              Add a free API key in Settings to pull a live price and typical daily move for a symbol.
            </p>
          )}

          <div className="flex rounded-xl bg-black/5 dark:bg-white/10 p-1">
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
          <p className="text-xs opacity-40 -mt-2">
            Long = you make money if the price goes <strong>up</strong>. Short = you make money if it goes <strong>down</strong>.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Entry price">
              <input className={inputCls} type="number" inputMode="decimal" value={entry} onChange={(e) => setEntry(e.target.value)} />
              <p className="text-xs opacity-40 mt-1">The price you plan to buy (or sell, for a short) at.</p>
            </Field>
            <Field label="Stop-loss price">
              <input className={inputCls} type="number" inputMode="decimal" value={stop} onChange={(e) => setStop(e.target.value)} />
              <p className="text-xs opacity-40 mt-1">Where you'll exit if it goes wrong. Below entry for a long, above for a short.</p>
            </Field>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowStopHelper((v) => !v)}
              className="text-xs font-medium underline underline-offset-2"
            >
              {showStopHelper ? 'Hide' : 'Still not sure where to put your stop? Tap here →'}
            </button>
            {showStopHelper && (
              <div className="mt-3 rounded-xl bg-black/5 dark:bg-white/10 p-3 space-y-3">
                <p className="text-xs opacity-50">
                  This gives you a starting point based on volatility, not a real technical level — always check it against your
                  own chart before using it.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Typical daily move">
                    <input className={inputCls} type="number" inputMode="decimal" value={atrValue} onChange={(e) => setAtrValue(e.target.value)} />
                    <p className="text-xs opacity-40 mt-1">
                      How far this market typically moves in a day (sometimes called "ATR"). Use the live lookup above to fill
                      this in automatically.
                    </p>
                  </Field>
                  <Field label="Buffer (× daily move)">
                    <input
                      className={inputCls}
                      type="number"
                      inputMode="decimal"
                      value={atrMultiplier}
                      onChange={(e) => setAtrMultiplier(e.target.value)}
                    />
                    <p className="text-xs opacity-40 mt-1">
                      How many days' worth of movement to leave as a buffer. Higher = a wider, safer stop but a smaller position.
                    </p>
                  </Field>
                </div>
                {atrSuggestedStop != null ? (
                  <div className="flex items-center justify-between">
                    <span className="text-sm">
                      Starting-point stop: <span className="font-bold tabular-nums">{cleanNumber(atrSuggestedStop)}</span>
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
                  <p className="text-xs opacity-50">Enter an entry price above and a typical-daily-move value to see a suggestion.</p>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card className="p-4 space-y-4">
          <h2 className="text-sm font-bold">3. How big is your target?</h2>
          <Field label="Target size (multiple of your risk)">
            <input className={inputCls} type="number" inputMode="decimal" value={rewardMultiple} onChange={(e) => setRewardMultiple(e.target.value)} />
          </Field>
          <p className="text-xs opacity-50 -mt-2">
            How many times your risk you're aiming to make back — sometimes called an "R multiple." A value of 2 means: if
            you're risking $100 on this trade, your target aims for a $200 profit, twice what you risked.
          </p>
        </Card>

        {!result.valid && result.error && (
          <Card className="p-4 border-amber-500/30 bg-amber-500/5">
            <p className="text-sm text-amber-600 dark:text-amber-400">{result.error}</p>
          </Card>
        )}

        {result.valid && (
          <Card className="p-4 space-y-4">
            <p className="text-sm leading-relaxed">
              <strong>In plain terms:</strong> {direction === 'long' ? 'buy' : 'short'} <strong>{result.shares.toLocaleString()}</strong>{' '}
              {market.trim() ? `shares/units of ${market.trim()}` : 'shares/units'} at <strong>{entry}</strong>. If it hits your stop
              at <strong>{stop}</strong>, you lose <strong>${(result.shares * result.perUnitRisk).toFixed(2)}</strong> ({riskPercent}%
              of your account). If it hits your target at <strong>{cleanNumber(result.target)}</strong>, you make{' '}
              <strong>${result.potentialProfit.toFixed(2)}</strong>.
            </p>
            <div className="space-y-3 pt-2 border-t border-black/5 dark:border-white/10">
              <Row label="Shares / units to buy" value={result.shares.toLocaleString()} big />
              <Row label="Dollar risk at this size" value={`$${(result.shares * result.perUnitRisk).toFixed(2)}`} />
              <Row label="Take-profit price" value={cleanNumber(result.target)} />
              <Row label="Potential profit at target" value={`$${result.potentialProfit.toFixed(2)}`} tone="green" />
            </div>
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
