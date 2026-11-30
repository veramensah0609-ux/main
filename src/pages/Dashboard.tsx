import { useTrades } from '../contexts/TradesContext'
import { breakdownBy, computeStats } from '../lib/stats'
import { Card, EmptyState, MeterRow, PageHeader, StatTile } from '../components/shared'
import EquityChart from '../components/EquityChart'

export default function Dashboard() {
  const { trades, loading } = useTrades()
  const stats = computeStats(trades)

  const bySetup = breakdownBy(trades, (t) => t.setupTag)
  const bySession = breakdownBy(trades, (t) => (t.session ? t.session.toUpperCase() : null))
  const byTimeframe = breakdownBy(trades, (t) => t.timeframe)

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
            label="Total P/L"
            value={`${stats.totalPnl >= 0 ? '+' : ''}$${stats.totalPnl.toFixed(2)}`}
            tone={stats.totalPnl >= 0 ? 'good' : 'critical'}
          />
        </div>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold">Equity curve</h2>
            <span className="text-xs opacity-50">Max drawdown ${stats.maxDrawdown.toFixed(2)}</span>
          </div>
          <EquityChart data={stats.equityCurve} />
        </Card>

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
