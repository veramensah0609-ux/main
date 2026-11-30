import { useState } from 'react'
import { endOfWeek, format, startOfWeek } from 'date-fns'
import { useTrades } from '../contexts/TradesContext'
import { loadWeeklyLesson, saveWeeklyLesson } from '../lib/settings'
import { Badge, Card, EmptyState, PageHeader } from '../components/shared'

export default function WeeklyReview() {
  const { trades } = useTrades()
  const [now] = useState(() => new Date())
  const weekStart = startOfWeek(now, { weekStartsOn: 1 })
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 })
  const weekStartISO = format(weekStart, 'yyyy-MM-dd')

  const [lesson, setLesson] = useState(() => loadWeeklyLesson(weekStartISO))
  const [saved, setSaved] = useState(false)

  const closedThisWeek = trades.filter((t) => {
    if (t.status !== 'closed' || !t.closedAt || t.rMultiple == null) return false
    const closed = new Date(t.closedAt)
    return closed >= weekStart && closed <= weekEnd
  })

  const best = closedThisWeek.length > 0 ? closedThisWeek.reduce((a, b) => ((b.rMultiple ?? 0) > (a.rMultiple ?? 0) ? b : a)) : null
  const worst = closedThisWeek.length > 0 ? closedThisWeek.reduce((a, b) => ((b.rMultiple ?? 0) < (a.rMultiple ?? 0) ? b : a)) : null

  function handleSave() {
    saveWeeklyLesson(weekStartISO, lesson)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div>
      <PageHeader title="Weekly review" subtitle={`${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d')}`} />
      <div className="px-4 space-y-4">
        {closedThisWeek.length === 0 ? (
          <EmptyState text="No closed trades this week yet." icon="🗓️" />
        ) : (
          <>
            {best && (
              <Card className="p-4 space-y-1">
                <h2 className="text-xs font-semibold opacity-50">Best trade</h2>
                <div className="flex items-center justify-between">
                  <span className="font-bold">{best.market}</span>
                  <Badge tone="green">{`${(best.rMultiple ?? 0) >= 0 ? '+' : ''}${(best.rMultiple ?? 0).toFixed(2)}R`}</Badge>
                </div>
                {best.note && <p className="text-sm opacity-60">{best.note}</p>}
              </Card>
            )}
            {worst && (
              <Card className="p-4 space-y-1">
                <h2 className="text-xs font-semibold opacity-50">Worst trade</h2>
                <div className="flex items-center justify-between">
                  <span className="font-bold">{worst.market}</span>
                  <Badge tone="red">{`${(worst.rMultiple ?? 0) >= 0 ? '+' : ''}${(worst.rMultiple ?? 0).toFixed(2)}R`}</Badge>
                </div>
                {worst.note && <p className="text-sm opacity-60">{worst.note}</p>}
              </Card>
            )}
          </>
        )}

        <Card className="p-4 space-y-3">
          <h2 className="text-sm font-bold">Lesson learned this week</h2>
          <textarea
            className="w-full rounded-xl bg-black/5 dark:bg-white/10 border border-transparent focus:border-black/20 dark:focus:border-white/30 outline-none px-3 py-2.5 text-[15px]"
            rows={4}
            value={lesson}
            onChange={(e) => setLesson(e.target.value)}
            placeholder="What's the one thing you'll do differently next week?"
          />
          <button
            onClick={handleSave}
            className="w-full py-3 rounded-2xl bg-emerald-600 text-white font-bold active:scale-[0.99] transition"
          >
            {saved ? 'Saved ✓' : 'Save lesson'}
          </button>
        </Card>
      </div>
    </div>
  )
}
