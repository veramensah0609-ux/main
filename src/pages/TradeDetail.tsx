import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import type { TradeResult } from '../lib/types'
import { calcPnl, calcRMultiple } from '../lib/calc'
import { useTrades } from '../contexts/TradesContext'
import { Badge, Card, Field, PageHeader, inputCls } from '../components/shared'

export default function TradeDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { trades, updateTrade, removeTrade } = useTrades()
  const trade = trades.find((t) => t.id === id)

  const [exitPrice, setExitPrice] = useState('')
  const [closing, setClosing] = useState(false)

  if (!trade) {
    return (
      <div>
        <PageHeader title="Trade" />
        <p className="px-4 text-sm opacity-50">Trade not found.</p>
      </div>
    )
  }

  const previewResult: TradeResult | null =
    exitPrice.trim() === ''
      ? null
      : Number(exitPrice) === trade.entry
        ? 'breakeven'
        : trade.direction === 'long'
          ? Number(exitPrice) > trade.entry
            ? 'win'
            : 'loss'
          : Number(exitPrice) < trade.entry
            ? 'win'
            : 'loss'

  const handleClose = async () => {
    const price = Number(exitPrice)
    if (!(price > 0) || !previewResult) return
    setClosing(true)
    const pnl = calcPnl({ direction: trade.direction, entry: trade.entry, shares: trade.shares, exitPrice: price })
    const rMultiple = calcRMultiple({ direction: trade.direction, entry: trade.entry, stop: trade.stop, exitPrice: price })
    await updateTrade({
      ...trade,
      status: 'closed',
      exitPrice: price,
      pnl,
      rMultiple,
      result: previewResult,
      closedAt: new Date().toISOString(),
    })
    setClosing(false)
  }

  const handleDelete = async () => {
    if (!confirm('Delete this trade? This can’t be undone.')) return
    await removeTrade(trade.id)
    navigate('/')
  }

  return (
    <div>
      <PageHeader title={trade.market} subtitle={format(parseISO(trade.createdAt), 'MMM d, yyyy · h:mm a')} />
      <div className="px-4 space-y-4">
        <Card className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Badge tone={trade.direction === 'long' ? 'green' : 'red'}>{trade.direction.toUpperCase()}</Badge>
            {trade.status === 'open' ? (
              <Badge tone="amber">OPEN</Badge>
            ) : (
              <Badge tone={trade.result === 'win' ? 'green' : trade.result === 'loss' ? 'red' : 'neutral'}>{trade.result?.toUpperCase()}</Badge>
            )}
          </div>

          {(trade.setupTag || trade.session || trade.timeframe) && (
            <div className="flex flex-wrap gap-1.5">
              {trade.setupTag && <Badge>{trade.setupTag}</Badge>}
              {trade.session && <Badge>{trade.session.toUpperCase()}</Badge>}
              {trade.timeframe && <Badge>{trade.timeframe}</Badge>}
            </div>
          )}

          <Detail label="Entry" value={trade.entry} />
          <Detail label="Stop" value={trade.stop} />
          <Detail label="Target" value={trade.target} />
          <Detail label="Shares / units" value={trade.shares} />
          <Detail label="Dollar risk" value={`$${trade.dollarRisk.toFixed(2)}`} />

          {trade.status === 'closed' && (
            <>
              <Detail label="Exit price" value={trade.exitPrice ?? '—'} />
              <Detail label="P/L" value={`${(trade.pnl ?? 0) >= 0 ? '+' : ''}$${(trade.pnl ?? 0).toFixed(2)}`} tone={(trade.pnl ?? 0) >= 0 ? 'green' : 'red'} />
              <Detail label="R-multiple" value={`${(trade.rMultiple ?? 0) >= 0 ? '+' : ''}${(trade.rMultiple ?? 0).toFixed(2)}R`} />
            </>
          )}
        </Card>

        {trade.note && (
          <Card className="p-4">
            <h2 className="text-xs font-semibold opacity-50 mb-1.5">Why I took it</h2>
            <p className="text-sm whitespace-pre-wrap">{trade.note}</p>
          </Card>
        )}

        <Card className="p-4">
          <h2 className="text-xs font-semibold opacity-50 mb-2">Pre-trade checklist</h2>
          <div className="space-y-1 text-sm">
            <ChecklistLine label="Trend checked" checked={trade.checklist.trendChecked} />
            <ChecklistLine label="Stop set at real invalidation" checked={trade.checklist.stopSet} />
            <ChecklistLine label="No news soon" checked={trade.checklist.noNewsSoon} />
            <ChecklistLine label="Risk ≤ 1%" checked={trade.riskPercent > 0 && trade.riskPercent <= 1} />
          </div>
        </Card>

        {trade.status === 'open' && (
          <Card className="p-4 space-y-3">
            <h2 className="text-sm font-bold">Close trade</h2>
            <Field label="Exit price">
              <input className={inputCls} type="number" inputMode="decimal" value={exitPrice} onChange={(e) => setExitPrice(e.target.value)} />
            </Field>
            {previewResult && (
              <p className="text-sm">
                Result:{' '}
                <Badge tone={previewResult === 'win' ? 'green' : previewResult === 'loss' ? 'red' : 'neutral'}>{previewResult.toUpperCase()}</Badge>
              </p>
            )}
            <button
              onClick={handleClose}
              disabled={!(Number(exitPrice) > 0) || closing}
              className="w-full py-3 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold disabled:opacity-30 active:scale-[0.99] transition"
            >
              {closing ? 'Closing…' : 'Mark as closed'}
            </button>
          </Card>
        )}

        <button onClick={handleDelete} className="w-full py-3 text-sm text-red-500 font-medium">
          Delete trade
        </button>
      </div>
    </div>
  )
}

function Detail({ label, value, tone }: { label: string; value: string | number; tone?: 'green' | 'red' }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm opacity-50">{label}</span>
      <span className={`font-semibold tabular-nums ${tone === 'green' ? 'text-emerald-600 dark:text-emerald-400' : tone === 'red' ? 'text-red-500' : ''}`}>
        {value}
      </span>
    </div>
  )
}

function ChecklistLine({ label, checked }: { label: string; checked: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className={checked ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}>{checked ? '✓' : '✕'}</span>
      <span className="opacity-80">{label}</span>
    </div>
  )
}
