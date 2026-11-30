import { useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import type { Direction } from '../lib/types'
import type { HistoricalBar } from '../lib/marketData'

const WIDTH = 600
const HEIGHT = 260
const PAD_LEFT = 54
const PAD_RIGHT = 54
const PAD_TOP = 16
const PAD_BOTTOM = 24

function niceStep(rough: number): number {
  if (rough <= 0) return 1
  const exp = Math.floor(Math.log10(rough))
  const base = rough / 10 ** exp
  const niced = base < 1.5 ? 1 : base < 3 ? 2 : base < 7 ? 5 : 10
  return niced * 10 ** exp
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) return [min]
  const step = niceStep((max - min) / count)
  const start = Math.ceil(min / step) * step
  const ticks: number[] = []
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 10000) / 10000)
  return ticks
}

interface Props {
  bars: HistoricalBar[]
  entry?: number
  stop?: number
  target?: number
  direction: Direction
}

export default function PriceChart({ bars, entry, stop, target }: Props) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const n = bars.length
  if (n === 0) return null

  const refLevels = [entry, stop, target].filter((v): v is number => v != null && v > 0)
  const domainMin = Math.min(...bars.map((b) => b.low), ...refLevels)
  const domainMax = Math.max(...bars.map((b) => b.high), ...refLevels)
  const span = domainMax - domainMin || 1
  const padded = span * 0.06

  const yFor = (v: number) => PAD_TOP + (1 - (v - (domainMin - padded)) / (span + padded * 2)) * (HEIGHT - PAD_TOP - PAD_BOTTOM)
  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT
  const slot = plotWidth / n
  const xFor = (i: number) => PAD_LEFT + slot * (i + 0.5)
  const bodyWidth = Math.min(16, slot * 0.6)

  const ticks = niceTicks(domainMin - padded, domainMax + padded, 4)
  const hovered = hoverIndex != null ? bars[hoverIndex] : null

  function handlePointer(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * WIDTH
    const idx = Math.floor((relX - PAD_LEFT) / slot)
    setHoverIndex(Math.max(0, Math.min(n - 1, idx)))
  }

  return (
    <div className="viz-root">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold opacity-60">Recent price action ({n} days)</span>
        <span className="text-xs opacity-40">green = up day · red = down day</span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label={`Candlestick chart of the last ${n} days`}
        onPointerMove={handlePointer}
        onPointerLeave={() => setHoverIndex(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD_LEFT} x2={WIDTH - PAD_RIGHT} y1={yFor(t)} y2={yFor(t)} stroke="var(--gridline)" strokeWidth={1} />
            <text x={PAD_LEFT - 8} y={yFor(t)} textAnchor="end" dominantBaseline="middle" fontSize={10} fill="var(--text-secondary)">
              {t}
            </text>
          </g>
        ))}

        {bars.map((bar, i) => {
          const up = bar.close >= bar.open
          const color = up ? 'var(--status-good)' : 'var(--status-critical)'
          const x = xFor(i)
          const bodyTop = yFor(Math.max(bar.open, bar.close))
          const bodyBottom = yFor(Math.min(bar.open, bar.close))
          return (
            <g key={bar.date} opacity={hoverIndex != null && hoverIndex !== i ? 0.45 : 1}>
              <line x1={x} x2={x} y1={yFor(bar.high)} y2={yFor(bar.low)} stroke={color} strokeWidth={1.5} />
              <rect
                x={x - bodyWidth / 2}
                y={bodyTop}
                width={bodyWidth}
                height={Math.max(1.5, bodyBottom - bodyTop)}
                fill={color}
                rx={1}
              />
              <rect x={x - slot / 2} y={PAD_TOP} width={slot} height={HEIGHT - PAD_TOP - PAD_BOTTOM} fill="transparent" />
            </g>
          )
        })}

        {entry != null && entry > 0 && (
          <g>
            <line x1={PAD_LEFT} x2={WIDTH - PAD_RIGHT} y1={yFor(entry)} y2={yFor(entry)} stroke="var(--series-1)" strokeWidth={1.5} strokeDasharray="4 3" />
            <text x={WIDTH - PAD_RIGHT + 6} y={yFor(entry)} dominantBaseline="middle" fontSize={10} fontWeight={700} fill="var(--series-1)">
              Entry
            </text>
          </g>
        )}
        {stop != null && stop > 0 && (
          <g>
            <line
              x1={PAD_LEFT}
              x2={WIDTH - PAD_RIGHT}
              y1={yFor(stop)}
              y2={yFor(stop)}
              stroke="var(--status-critical)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text x={WIDTH - PAD_RIGHT + 6} y={yFor(stop)} dominantBaseline="middle" fontSize={10} fontWeight={700} fill="var(--status-critical)">
              Stop
            </text>
          </g>
        )}
        {target != null && target > 0 && (
          <g>
            <line
              x1={PAD_LEFT}
              x2={WIDTH - PAD_RIGHT}
              y1={yFor(target)}
              y2={yFor(target)}
              stroke="var(--status-good)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text x={WIDTH - PAD_RIGHT + 6} y={yFor(target)} dominantBaseline="middle" fontSize={10} fontWeight={700} fill="var(--status-good)">
              Target
            </text>
          </g>
        )}
      </svg>

      {hovered && (
        <div
          className="mt-1 inline-flex gap-3 rounded-lg px-2.5 py-1.5 text-xs shadow-md"
          style={{ background: 'var(--surface-1)', border: '1px solid var(--gridline)' }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>{format(parseISO(hovered.date), 'MMM d')}</span>
          <span className="tabular-nums">O {hovered.open}</span>
          <span className="tabular-nums">H {hovered.high}</span>
          <span className="tabular-nums">L {hovered.low}</span>
          <span className="tabular-nums font-semibold">C {hovered.close}</span>
        </div>
      )}
    </div>
  )
}
