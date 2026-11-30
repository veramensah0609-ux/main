import { useEffect, useState } from 'react'
import type { Direction } from '../lib/types'
import { calcPositionSize } from '../lib/calc'
import { loadDefaults, saveDefaults } from '../lib/settings'
import { Card, Field, PageHeader, inputCls } from '../components/shared'

export default function Calculator() {
  const defaults = loadDefaults()
  const [accountSize, setAccountSize] = useState(String(defaults.accountSize))
  const [riskPercent, setRiskPercent] = useState(String(defaults.riskPercent))
  const [rewardMultiple, setRewardMultiple] = useState(String(defaults.rewardMultiple))
  const [direction, setDirection] = useState<Direction>('long')
  const [entry, setEntry] = useState('')
  const [stop, setStop] = useState('')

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

  return (
    <div>
      <PageHeader title="Calculator" subtitle="Position size from your risk, not a guess" />
      <div className="px-4 space-y-4">
        <Card className="p-4">
          <div className="flex rounded-xl bg-black/5 dark:bg-white/10 p-1 mb-4">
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
