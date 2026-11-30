import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import type { TradeResult } from '../lib/types'
import { calcPnl, calcRMultiple } from '../lib/calc'
import { deleteScreenshot, getScreenshot, putScreenshot } from '../lib/db'
import { useTrades } from '../contexts/TradesContext'
import { Badge, Card, Field, PageHeader, inputCls } from '../components/shared'

export default function TradeDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { trades, updateTrade, removeTrade } = useTrades()
  const trade = trades.find((t) => t.id === id)

  const [exitPrice, setExitPrice] = useState('')
  const [followedPlan, setFollowedPlan] = useState<boolean | null>(null)
  const [closing, setClosing] = useState(false)
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!trade) return
    let url: string | null = null
    getScreenshot(trade.id).then((blob) => {
      if (blob) {
        url = URL.createObjectURL(blob)
        setScreenshotUrl(url)
      } else {
        setScreenshotUrl(null)
      }
    })
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [trade])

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
      followedPlan,
      closedAt: new Date().toISOString(),
    })
    setClosing(false)
  }

  const handleScreenshotChange = async (file: File | null) => {
    if (!file) return
    await putScreenshot(trade.id, file)
    if (screenshotUrl) URL.revokeObjectURL(screenshotUrl)
    setScreenshotUrl(URL.createObjectURL(file))
  }

  const handleScreenshotRemove = async () => {
    await deleteScreenshot(trade.id)
    if (screenshotUrl) URL.revokeObjectURL(screenshotUrl)
    setScreenshotUrl(null)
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

          {(trade.setupTag || trade.session || trade.timeframe || trade.emotion) && (
            <div className="flex flex-wrap gap-1.5">
              {trade.setupTag && <Badge>{trade.setupTag}</Badge>}
              {trade.session && <Badge>{trade.session.toUpperCase()}</Badge>}
              {trade.timeframe && <Badge>{trade.timeframe}</Badge>}
              {trade.emotion && <Badge tone="amber">{trade.emotion.toUpperCase()}</Badge>}
            </div>
          )}

          <Detail label="Entry" value={trade.entry} />
          <Detail label="Stop" value={trade.stop} />
          <Detail label="Target" value={trade.target} />
          <Detail label="Shares / units" value={trade.shares} />
          <Detail label="Dollar risk" value={`$${trade.dollarRisk.toFixed(2)}`} />
          {trade.fees > 0 && <Detail label="Fees" value={`$${trade.fees.toFixed(2)}`} />}

          {trade.status === 'closed' && (
            <>
              <Detail label="Exit price" value={trade.exitPrice ?? '—'} />
              <Detail label="P/L (gross)" value={`${(trade.pnl ?? 0) >= 0 ? '+' : ''}$${(trade.pnl ?? 0).toFixed(2)}`} tone={(trade.pnl ?? 0) >= 0 ? 'green' : 'red'} />
              {trade.fees > 0 && (
                <Detail
                  label="Net P/L (after fees)"
                  value={`${(trade.pnl ?? 0) - trade.fees >= 0 ? '+' : ''}$${((trade.pnl ?? 0) - trade.fees).toFixed(2)}`}
                  tone={(trade.pnl ?? 0) - trade.fees >= 0 ? 'green' : 'red'}
                />
              )}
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
          {trade.status === 'closed' && trade.followedPlan != null && (
            <div className="mt-2 pt-2 border-t border-black/5 dark:border-white/10">
              <ChecklistLine label="Followed plan on this trade" checked={trade.followedPlan} />
            </div>
          )}
        </Card>

        <Card className="p-4 space-y-3">
          <h2 className="text-xs font-semibold opacity-50">Screenshot</h2>
          {screenshotUrl ? (
            <div className="space-y-2">
              <img src={screenshotUrl} alt="Chart screenshot" className="rounded-xl w-full" />
              <div className="flex gap-2">
                <label className="flex-1 text-center py-2 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-semibold cursor-pointer">
                  Replace
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleScreenshotChange(e.target.files?.[0] ?? null)}
                  />
                </label>
                <button onClick={handleScreenshotRemove} className="flex-1 py-2 rounded-xl bg-red-500/10 text-red-500 text-xs font-semibold">
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <label className="block text-center py-3 rounded-xl bg-black/5 dark:bg-white/10 text-sm font-medium cursor-pointer">
              Attach a chart screenshot
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleScreenshotChange(e.target.files?.[0] ?? null)} />
            </label>
          )}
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
            <Field label="Did you follow your plan on this trade?">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFollowedPlan(true)}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${
                    followedPlan === true ? 'bg-emerald-600 text-white' : 'bg-black/5 dark:bg-white/10 opacity-60'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setFollowedPlan(false)}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${
                    followedPlan === false ? 'bg-red-500 text-white' : 'bg-black/5 dark:bg-white/10 opacity-60'
                  }`}
                >
                  No
                </button>
              </div>
            </Field>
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
