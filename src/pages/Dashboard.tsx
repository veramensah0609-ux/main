import { Link } from 'react-router-dom'
import { useTrades } from '../contexts/TradesContext'
import { breakdownBy, brokenPlanPnl, computeStats, evaluateGraduation, netPnl, rulesFollowedPercent } from '../lib/stats'
import { loadDefaults, loadDisciplineSettings } from '../lib/settings'
import { EMOTIONS } from '../lib/types'
import { Card, EmptyState, MeterRow, PageHeader, StatTile } from '../components/shared'
import EquityChart from '../components/EquityChart'

export default function Dashboard() {
  const { trades, loading } = useTrades()
  const stats = computeStats(trades)
  const discipline = loadDisciplineSettings()
  const defaults = loadDefaults()

  const bySetup = breakdownBy(trades, (t) => t.setupTag)
  const bySession = breakdownBy(trades, (t) => (t.session ? t.session.toUpperCase() : null))
  const byTimeframe = breakdownBy(trades, (t) => t.timeframe)
  const byEmotion = breakdownBy(trades, (t) => (t.emotion ? EMOTIONS.find((e) => e.value === t.emotion)?.label ?? null : null))

  const rulesPct = rulesFollowedPercent(trades)
  const brokenCost = brokenPlanPnl(trades)
  const net = netPnl(trades)
  const graduation = evaluateGraduation(trades, stats, discipline, defaults.accountSize)

  if (loading) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <p className="px-4 text-sm opacity-40 text-center py-10">Loading…</p>
      </div>
    )
  }

  if (stats.closedTrades === 0) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="This tells you if it's working" />
        <div className="px-4">
          <EmptyState text="Close some trades to see win rate, profit factor, and your equity curve." icon="📊" />
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`${stats.closedTrades} closed · ${stats.openTrades} open`} />
      <div className="px-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Win rate" value={stats.winRate != null ? `${stats.winRate.toFixed(0)}%` : '—'} />
          <StatTile
            label="Profit factor"
            value={stats.profitFactor == null ? '—' : stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2)}
            tone={stats.profitFactor != null && stats.profitFactor >= 1 ? 'good' : 'critical'}
          />
          <StatTile label="Avg win" value={stats.avgWin != null ? `$${stats.avgWin.toFixed(2)}` : '—'} />
          <StatTile label="Avg loss" value={stats.avgLoss != null ? `-$${stats.avgLoss.toFixed(2)}` : '—'} />
          <StatTile label="Avg R-multiple" value={stats.avgR != null ? `${stats.avgR >= 0 ? '+' : ''}${stats.avgR.toFixed(2)}R` : '—'} />
          <StatTile
            label="Total P/L (gross)"
            value={`${stats.totalPnl >= 0 ? '+' : ''}$${stats.totalPnl.toFixed(2)}`}
            tone={stats.totalPnl >= 0 ? 'good' : 'critical'}
          />
          <StatTile label="Net P/L (after fees)" value={`${net >= 0 ? '+' : ''}$${net.toFixed(2)}`} tone={net >= 0 ? 'good' : 'critical'} />
          <StatTile
            label="Rules followed"
            value={rulesPct != null ? `${rulesPct.toFixed(0)}%` : '—'}
            tone={rulesPct == null ? undefined : rulesPct >= discipline.rulesFollowedTargetPercent ? 'good' : 'critical'}
          />
          <StatTile
            label="Cost of broken-plan trades"
            value={`${brokenCost >= 0 ? '+' : ''}$${brokenCost.toFixed(2)}`}
            tone={brokenCost === 0 ? undefined : brokenCost < 0 ? 'critical' : 'good'}
          />
        </div>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold">Equity curve</h2>
            <span className="text-xs opacity-50">Max drawdown ${stats.maxDrawdown.toFixed(2)}</span>
          </div>
          <EquityChart data={stats.equityCurve} />
        </Card>

        <Card className="p-4 space-y-3 viz-root">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Ready for real money?</h2>
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-full"
              style={{
                color: graduation.ready ? 'var(--status-good)' : 'var(--status-critical)',
                background: graduation.ready ? 'color-mix(in srgb, var(--status-good) 15%, transparent)' : 'color-mix(in srgb, var(--status-critical) 15%, transparent)',
              }}
            >
              {graduation.ready ? 'Ready' : 'Not yet'}
            </span>
          </div>
          <GraduationLine
            label={`${graduation.closedTrades} / ${graduation.tradesTarget} trades logged`}
            ok={graduation.tradesOk}
          />
          <GraduationLine
            label={`Average R-multiple positive${graduation.avgR != null ? ` (${graduation.avgR >= 0 ? '+' : ''}${graduation.avgR.toFixed(2)}R)` : ''}`}
            ok={graduation.avgROk}
          />
          <GraduationLine
            label={`Rules followed ≥ ${graduation.rulesTarget}%${graduation.rulesFollowedPct != null ? ` (${graduation.rulesFollowedPct.toFixed(0)}%)` : ' (no data yet)'}`}
            ok={graduation.rulesOk}
          />
          <GraduationLine
            label={`Drawdown under ${graduation.drawdownLimitPercent}% (${graduation.drawdownPercent.toFixed(1)}%)`}
            ok={graduation.drawdownOk}
          />
        </Card>

        <Link to="/weekly-review">
          <Card className="p-4 flex items-center justify-between active:scale-[0.99] transition">
            <span className="text-sm font-semibold">Weekly review</span>
            <span className="opacity-40">→</span>
          </Card>
        </Link>

        {byEmotion.length > 0 && (
          <Card className="p-4 space-y-3">
            <h2 className="text-sm font-bold">By emotion</h2>
            {byEmotion.map((g) => (
              <MeterRow
                key={g.key}
                label={g.key}
                pct={g.winRate ?? 0}
                caption={`${(g.winRate ?? 0).toFixed(0)}% · ${g.count} trade${g.count === 1 ? '' : 's'}${g.avgR != null ? ` · ${g.avgR >= 0 ? '+' : ''}${g.avgR.toFixed(1)}R` : ''}`}
              />
            ))}
          </Card>
        )}

        {bySession.length > 0 && (
          <Card className="p-4 space-y-3">
            <h2 className="text-sm font-bold">By session</h2>
            {bySession.map((g) => (
              <MeterRow
                key={g.key}
                label={g.key}
                pct={g.winRate ?? 0}
                caption={`${(g.winRate ?? 0).toFixed(0)}% · ${g.count} trade${g.count === 1 ? '' : 's'}${g.avgR != null ? ` · ${g.avgR >= 0 ? '+' : ''}${g.avgR.toFixed(1)}R` : ''}`}
              />
            ))}
          </Card>
        )}

        {bySetup.length > 0 && (
          <Card className="p-4 space-y-3">
            <h2 className="text-sm font-bold">By setup</h2>
            {bySetup.map((g) => (
              <MeterRow
                key={g.key}
                label={g.key}
                pct={g.winRate ?? 0}
                caption={`${(g.winRate ?? 0).toFixed(0)}% · ${g.count} trade${g.count === 1 ? '' : 's'}${g.avgR != null ? ` · ${g.avgR >= 0 ? '+' : ''}${g.avgR.toFixed(1)}R` : ''}`}
              />
            ))}
          </Card>
        )}

        {byTimeframe.length > 0 && (
          <Card className="p-4 space-y-3">
            <h2 className="text-sm font-bold">By timeframe</h2>
            {byTimeframe.map((g) => (
              <MeterRow
                key={g.key}
                label={g.key}
                pct={g.winRate ?? 0}
                caption={`${(g.winRate ?? 0).toFixed(0)}% · ${g.count} trade${g.count === 1 ? '' : 's'}${g.avgR != null ? ` · ${g.avgR >= 0 ? '+' : ''}${g.avgR.toFixed(1)}R` : ''}`}
              />
            ))}
          </Card>
        )}
      </div>
    </div>
  )
}

function GraduationLine({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span style={{ color: ok ? 'var(--status-good)' : 'var(--status-critical)' }}>{ok ? '✓' : '✕'}</span>
      <span className="opacity-80">{label}</span>
    </div>
  )
}
