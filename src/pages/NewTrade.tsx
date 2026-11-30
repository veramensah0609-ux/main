import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ChecklistAnswers, Direction, Session, Trade } from '../lib/types'
import { SESSIONS, TIMEFRAMES } from '../lib/types'
import { calcPositionSize } from '../lib/calc'
import { loadDefaults, saveDefaults } from '../lib/settings'
import { useTrades } from '../contexts/TradesContext'
import { Card, Field, PageHeader, inputCls } from '../components/shared'

const MAX_RISK_PERCENT = 1
const SETUP_SUGGESTIONS = ['Breakout', 'Pullback', 'Reversal', 'Range', 'Trend-follow', 'News']

export default function NewTrade() {
  const navigate = useNavigate()
  const { addTrade } = useTrades()
  const defaults = loadDefaults()

  const [market, setMarket] = useState('')
  const [direction, setDirection] = useState<Direction>('long')
  const [accountSize, setAccountSize] = useState(String(defaults.accountSize))
  const [riskPercent, setRiskPercent] = useState(String(defaults.riskPercent))
  const [rewardMultiple, setRewardMultiple] = useState(String(defaults.rewardMultiple))
  const [entry, setEntry] = useState('')
  const [stop, setStop] = useState('')
  const [note, setNote] = useState('')
  const [setupTag, setSetupTag] = useState('')
  const [session, setSession] = useState<Session | null>(null)
  const [timeframe, setTimeframe] = useState<string | null>(null)
  const [checklist, setChecklist] = useState<ChecklistAnswers>({ trendChecked: false, stopSet: false, noNewsSoon: false })
  const [saving, setSaving] = useState(false)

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
      status: 'open',
      result: null,
      exitPrice: null,
      pnl: null,
      rMultiple: null,
      closedAt: null,
    }

    await addTrade(trade)
    setSaving(false)
    navigate('/')
  }

  return (
    <div>
      <PageHeader title="New trade" />
      <div className="px-4 space-y-4">
        <Card className="p-4 space-y-4">
          <Field label="Market / symbol">
            <input className={inputCls} value={market} onChange={(e) => setMarket(e.target.value)} placeholder="e.g. EURUSD, AAPL" />
          </Field>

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
            <Field label="Risk (%)">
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

          {!result.valid && result.error && <p className="text-sm text-amber-600 dark:text-amber-400">{result.error}</p>}

          {result.valid && (
            <div className="rounded-xl bg-black/5 dark:bg-white/10 p-3 text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="opacity-50">Shares / units</span>
                <span className="font-bold tabular-nums">{result.shares.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-50">Dollar risk</span>
                <span className="font-bold tabular-nums">${(result.shares * result.perUnitRisk).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-50">Take profit</span>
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
