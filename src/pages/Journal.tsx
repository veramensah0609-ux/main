import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { useTrades } from '../contexts/TradesContext'
import { Badge, Card, EmptyState, PageHeader } from '../components/shared'

export default function Journal() {
  const { trades, loading } = useTrades()

  return (
    <div>
      <PageHeader title="Journal" subtitle={trades.length > 0 ? `${trades.length} trade${trades.length === 1 ? '' : 's'}` : undefined} />
      <div className="px-4 space-y-3">
        {loading && <p className="text-sm opacity-40 text-center py-10">Loading…</p>}
        {!loading && trades.length === 0 && <EmptyState text="No trades yet. Tap + to log your first one." />}
        {trades.map((trade) => (
          <Link key={trade.id} to={`/trade/${trade.id}`}>
            <Card className="p-4 active:scale-[0.99] transition">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[15px]">{trade.market}</span>
                  <Badge tone={trade.direction === 'long' ? 'green' : 'red'}>{trade.direction.toUpperCase()}</Badge>
                  {trade.status === 'open' ? (
                    <Badge tone="amber">OPEN</Badge>
                  ) : (
                    <Badge tone={trade.result === 'win' ? 'green' : trade.result === 'loss' ? 'red' : 'neutral'}>
                      {trade.result?.toUpperCase()}
                    </Badge>
                  )}
                </div>
                <span className="text-xs opacity-40">{format(parseISO(trade.createdAt), 'MMM d')}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="opacity-50">
                  Entry {trade.entry} · Stop {trade.stop} · Target {trade.target}
                </span>
                <span className="font-semibold tabular-nums">
                  {trade.status === 'closed' && trade.pnl != null
                    ? `${trade.pnl >= 0 ? '+' : ''}$${trade.pnl.toFixed(2)}${trade.rMultiple != null ? ` (${trade.rMultiple >= 0 ? '+' : ''}${trade.rMultiple.toFixed(1)}R)` : ''}`
                    : `Risk $${trade.dollarRisk.toFixed(2)}`}
                </span>
              </div>
              {(trade.setupTag || trade.session || trade.timeframe) && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {trade.setupTag && <Badge>{trade.setupTag}</Badge>}
                  {trade.session && <Badge>{trade.session.toUpperCase()}</Badge>}
                  {trade.timeframe && <Badge>{trade.timeframe}</Badge>}
                </div>
              )}
              {trade.note && <p className="text-sm opacity-60 mt-2 line-clamp-2">{trade.note}</p>}
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
