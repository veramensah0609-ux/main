import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ChecklistAnswers, Direction, Emotion, Session, Trade } from '../lib/types'
import { EMOTIONS, SESSIONS, TIMEFRAMES } from '../lib/types'
import { calcPositionSize } from '../lib/calc'
import { loadDefaults, loadDisciplineSettings, loadFmpApiKey, saveDefaults } from '../lib/settings'
import { getLockoutState } from '../lib/stats'
import { putScreenshot } from '../lib/db'
import { computeATR, fetchHistoricalBars, fetchQuote, fetchUpcomingEarnings, type HistoricalBar, type UpcomingEarnings } from '../lib/marketData'
import { useTrades } from '../contexts/TradesContext'
import { Card, Field, PageHeader, inputCls } from '../components/shared'
import PriceChart from '../components/PriceChart'

const MAX_RISK_PERCENT = 1
const SETUP_SUGGESTIONS = ['Breakout', 'Pullback', 'Reversal', 'Range', 'Trend-follow', 'News']

export default function NewTrade() {
  const navigate = useNavigate()
  const { trades, addTrade } = useTrades()
  const defaults = loadDefaults()
  const discipline = loadDisciplineSettings()

  const [market, setMarket] = useState('')
  const [direction, setDirection] = useState<Direction>('long')
  const [accountSize, setAccountSize] = useState(String(defaults.accountSize))
  const [riskPercent, setRiskPercent] = useState(String(defaults.riskPercent))
  const [rewardMultiple, setRewardMultiple] = useState(String(defaults.rewardMultiple))
  const [entry, setEntry] = useState('')
  const [stop, setStop] = useState('')
  const [fees, setFees] = useState('0')
  const [note, setNote] = useState('')
  const [setupTag, setSetupTag] = useState('')
  const [session, setSession] = useState<Session | null>(null)
  const [timeframe, setTimeframe] = useState<string | null>(null)
  const [emotion, setEmotion] = useState<Emotion | null>(null)
  const [checklist, setChecklist] = useState<ChecklistAnswers>({ trendChecked: false, stopSet: false, noNewsSoon: false })
  const [saving, setSaving] = useState(false)

  const [showStopHelper, setShowStopHelper] = useState(false)
  const [atrValue, setAtrValue] = useState('')
  const [atrMultiplier, setAtrMultiplier] = useState(String(discipline.atrMultiplier))

  const [screenshotFile, setScreenshotFile] = useState<File | null>(null)
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null)

  const apiKey = loadFmpApiKey()
  const [liveStatus, setLiveStatus] = useState<'idle' | 'loading' | 'error' | 'done'>('idle')
  const [liveError, setLiveError] = useState('')
  const [livePrice, setLivePrice] = useState<number | null>(null)
  const [liveAtr, setLiveAtr] = useState<number | null>(null)
  const [liveBars, setLiveBars] = useState<HistoricalBar[] | null>(null)
  const [liveEarnings, setLiveEarnings] = useState<UpcomingEarnings | null>(null)

  const lockout = getLockoutState(trades, discipline, Number(accountSize) || defaults.accountSize)

  useEffect(() => {
    return () => {
      if (screenshotPreview) URL.revokeObjectURL(screenshotPreview)
    }
  }, [screenshotPreview])

  const result = calcPositionSize({
    accountSize: Number(accountSize),
    riskPercent: Number(riskPercent),
    rewardMultiple: Number(rewardMultiple) || 2,
    entry: Number(entry),
    stop: Number(stop),
    direction,
  })

  const riskOk = Number(riskPercent) > 0 && Number(riskPercent) <= MAX_RISK_PERCENT
  const checklistComplete = checklist.trendChecked && checklist.stopSet && checklist.noNewsSoon && riskOk
  const canSave = market.trim().length > 0 && result.valid && checklistComplete

  function toggle(key: keyof ChecklistAnswers) {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  async function handleSave() {
    if (!canSave || !result.valid) return
    setSaving(true)

    const acc = Number(accountSize)
    const risk = Number(riskPercent)
    const reward = Number(rewardMultiple) || 2
    saveDefaults({ accountSize: acc, riskPercent: risk, rewardMultiple: reward })

    const trade: Trade = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      market: market.trim(),
      direction,
      accountSize: acc,
      riskPercent: risk,
      entry: Number(entry),
      stop: Number(stop),
      target: result.target,
      shares: result.shares,
      dollarRisk: result.shares * result.perUnitRisk,
      note: note.trim(),
      checklist,
      setupTag: setupTag.trim() || null,
      session,
      timeframe,
      emotion,
      fees: Number(fees) || 0,
      status: 'open',
      result: null,
      exitPrice: null,
      pnl: null,
      rMultiple: null,
      followedPlan: null,
      closedAt: null,
    }

    await addTrade(trade)
    if (screenshotFile) await putScreenshot(trade.id, screenshotFile)
    setSaving(false)
    navigate('/')
  }

  function handleScreenshotChange(file: File | null) {
    if (screenshotPreview) URL.revokeObjectURL(screenshotPreview)
    setScreenshotFile(file)
    setScreenshotPreview(file ? URL.createObjectURL(file) : null)
  }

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

  const atrSuggestedStop =
    entry && atrValue && Number(atrValue) > 0
      ? direction === 'long'
        ? Number(entry) - Number(atrValue) * (Number(atrMultiplier) || 1.5)
        : Number(entry) + Number(atrValue) * (Number(atrMultiplier) || 1.5)
      : null

  if (lockout.locked) {
    return (
      <div>
        <PageHeader title="New trade" />
        <div className="px-4">
          <Card className="p-4 space-y-2 viz-root" style={{ border: '1px solid var(--status-critical)' }}>
            <h2 className="text-sm font-bold" style={{ color: 'var(--status-critical)' }}>
              {lockout.reason === 'daily-loss-limit' ? 'Daily loss limit hit' : 'Cooldown active'}
            </h2>
            <p className="text-sm opacity-70">
              {lockout.reason === 'daily-loss-limit'
                ? `You're down $${lockout.todaysLoss.toFixed(2)} today, at or past your ${discipline.dailyLossLimitPercent}% daily limit ($${lockout.dailyLossLimit.toFixed(2)}). New entries are locked until tomorrow.`
                : `Your last ${discipline.cooldownLossCount} trades in a row were losses. New entries are locked for the rest of today to stop revenge trading — it resets tomorrow.`}
            </p>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="New trade"
        right={
          <Link to="/glossary" className="text-xs font-semibold underline underline-offset-2 opacity-70 pt-1.5">
            Glossary
          </Link>
        }
      />
      <div className="px-4 space-y-4">
        <Card className="p-4 space-y-4">
          <Field label="Market / symbol">
            <input className={inputCls} value={market} onChange={(e) => setMarket(e.target.value)} placeholder="e.g. EURUSD, AAPL" />
          </Field>

          {apiKey.trim() ? (
            <div>
              <button
                type="button"
                onClick={handleCheckLiveData}
                disabled={!market.trim() || liveStatus === 'loading'}
                className="text-xs font-medium opacity-50 underline underline-offset-2 disabled:opacity-20"
              >
                {liveStatus === 'loading' ? 'Checking…' : "Get this symbol's live price & typical daily move"}
              </button>

              {liveStatus === 'error' && <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">{liveError}</p>}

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
                      {liveEarnings.date}) — consider waiting.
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
              Add a free API key in Settings to pull a live price and typical daily move for this symbol.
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

          <div className="grid grid-cols-2 gap-3">
            <Field label="Account size ($)">
              <input className={inputCls} type="number" inputMode="decimal" value={accountSize} onChange={(e) => setAccountSize(e.target.value)} />
            </Field>
            <Field label="Risk per trade (%)">
              <input className={inputCls} type="number" inputMode="decimal" value={riskPercent} onChange={(e) => setRiskPercent(e.target.value)} />
              <p className="text-xs opacity-40 mt-1">Most you're OK losing on this one trade.</p>
            </Field>
            <Field label="Entry price">
              <input className={inputCls} type="number" inputMode="decimal" value={entry} onChange={(e) => setEntry(e.target.value)} />
            </Field>
            <Field label="Stop-loss price">
              <input className={inputCls} type="number" inputMode="decimal" value={stop} onChange={(e) => setStop(e.target.value)} />
              <p className="text-xs opacity-40 mt-1">Where you'll exit if it goes wrong.</p>
            </Field>
            <Field label="Target size (× risk)">
              <input className={inputCls} type="number" inputMode="decimal" value={rewardMultiple} onChange={(e) => setRewardMultiple(e.target.value)} />
              <p className="text-xs opacity-40 mt-1">2 = aim to make double what you're risking.</p>
            </Field>
            <Field label="Fees / commission ($)">
              <input className={inputCls} type="number" inputMode="decimal" value={fees} onChange={(e) => setFees(e.target.value)} />
            </Field>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowStopHelper((v) => !v)}
              className="text-xs font-medium opacity-50 underline underline-offset-2"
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
                  </Field>
                  <Field label="Buffer (× daily move)">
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
                      Starting-point stop: <span className="font-bold tabular-nums">{atrSuggestedStop.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}</span>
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

          {!result.valid && result.error && <p className="text-sm text-amber-600 dark:text-amber-400">{result.error}</p>}

          {result.valid && (
            <div className="rounded-xl bg-black/5 dark:bg-white/10 p-3 text-sm space-y-3">
              <p className="opacity-70 leading-relaxed">
                {direction === 'long' ? 'Buy' : 'Short'} <strong>{result.shares.toLocaleString()}</strong> at <strong>{entry}</strong>.
                Lose <strong>${(result.shares * result.perUnitRisk).toFixed(2)}</strong> at your stop, make{' '}
                <strong>${result.potentialProfit.toFixed(2)}</strong> at your target.
              </p>
              <div className="flex justify-between pt-2 border-t border-black/5 dark:border-white/10">
                <span className="opacity-50">Shares / units</span>
                <span className="font-bold tabular-nums">{result.shares.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-50">Dollar risk</span>
                <span className="font-bold tabular-nums">${(result.shares * result.perUnitRisk).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-50">Take-profit price</span>
                <span className="font-bold tabular-nums">{result.target.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}</span>
              </div>
            </div>
          )}

          <Field label="Why I took it">
            <textarea
              className={inputCls}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Setup, reasoning, what you're watching…"
            />
          </Field>
        </Card>

        <Card className="p-4 space-y-4">
          <h2 className="text-sm font-bold">Tags</h2>

          <Field label="Setup">
            <input
              className={inputCls}
              value={setupTag}
              onChange={(e) => setSetupTag(e.target.value)}
              placeholder="e.g. Breakout"
              list="setup-suggestions"
            />
            <datalist id="setup-suggestions">
              {SETUP_SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {SETUP_SUGGESTIONS.map((s) => (
                <Chip key={s} active={setupTag === s} onClick={() => setSetupTag(s)}>
                  {s}
                </Chip>
              ))}
            </div>
          </Field>

          <Field label="Session">
            <div className="flex flex-wrap gap-1.5">
              {SESSIONS.map((s) => (
                <Chip key={s.value} active={session === s.value} onClick={() => setSession(session === s.value ? null : s.value)}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </Field>

          <Field label="Timeframe">
            <div className="flex flex-wrap gap-1.5">
              {TIMEFRAMES.map((tf) => (
                <Chip key={tf} active={timeframe === tf} onClick={() => setTimeframe(timeframe === tf ? null : tf)}>
                  {tf}
                </Chip>
              ))}
            </div>
          </Field>

          <Field label="How are you feeling?">
            <div className="flex flex-wrap gap-1.5">
              {EMOTIONS.map((e) => (
                <Chip key={e.value} active={emotion === e.value} onClick={() => setEmotion(emotion === e.value ? null : e.value)}>
                  {e.label}
                </Chip>
              ))}
            </div>
          </Field>
        </Card>

        <Card className="p-4 space-y-3">
          <h2 className="text-sm font-bold">Screenshot (optional)</h2>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleScreenshotChange(e.target.files?.[0] ?? null)}
            className="text-sm file:mr-3 file:py-2 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-black/5 dark:file:bg-white/10"
          />
          {screenshotPreview && <img src={screenshotPreview} alt="Chart screenshot preview" className="mt-2 rounded-xl max-h-48 w-auto" />}
        </Card>

        <Card className="p-4 space-y-3">
          <h2 className="text-sm font-bold">Pre-trade checklist</h2>
          <p className="text-xs opacity-50 -mt-1">All four must be true to save this trade.</p>

          <ChecklistRow checked={checklist.trendChecked} onToggle={() => toggle('trendChecked')} label="I checked the higher-timeframe trend" />
          <ChecklistRow checked={checklist.stopSet} onToggle={() => toggle('stopSet')} label="My stop is a real invalidation point, not a guess" />
          <ChecklistRow checked={checklist.noNewsSoon} onToggle={() => toggle('noNewsSoon')} label="No major news/earnings event coming up soon" />

          <div className="flex items-start gap-3 py-1">
            <div
              className={`h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                riskOk ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-red-500 text-red-500'
              }`}
            >
              {riskOk ? '✓' : '✕'}
            </div>
            <span className={`text-sm ${riskOk ? '' : 'text-red-500'}`}>
              Risk ≤ {MAX_RISK_PERCENT}% of account <span className="opacity-50">(auto-checked from your inputs above)</span>
            </span>
          </div>
        </Card>

        <button
          onClick={handleSave}
          disabled={!canSave || saving}
          className="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-bold disabled:opacity-30 active:scale-[0.99] transition"
        >
          {saving ? 'Saving…' : 'Save trade'}
        </button>
      </div>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
        active ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900' : 'bg-black/5 dark:bg-white/10 opacity-60'
      }`}
    >
      {children}
    </button>
  )
}

function ChecklistRow({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <button onClick={onToggle} className="flex items-start gap-3 py-1 w-full text-left">
      <div
        className={`h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition ${
          checked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-black/20 dark:border-white/30'
        }`}
      >
        {checked && '✓'}
      </div>
      <span className="text-sm">{label}</span>
    </button>
  )
}
