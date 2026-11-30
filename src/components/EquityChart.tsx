import { useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import type { EquityPoint } from '../lib/stats'

const WIDTH = 600
const HEIGHT = 220
const PAD_LEFT = 44
const PAD_RIGHT = 12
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
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 100) / 100)
  return ticks
}

function fmtMoney(v: number): string {
  const abs = Math.abs(v)
  const sign = v < 0 ? '-' : ''
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}K`
  return `${sign}$${abs.toFixed(0)}`
}

export default function EquityChart({ data }: { data: EquityPoint[] }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const n = data.length
  const values = data.map((d) => d.cumulative)
  const domainMin = Math.min(0, ...values)
  const domainMax = Math.max(0, ...values)
  const span = domainMax - domainMin || 1
  const padded = span * 0.08

  const yFor = (v: number) => PAD_TOP + (1 - (v - (domainMin - padded)) / (span + padded * 2)) * (HEIGHT - PAD_TOP - PAD_BOTTOM)
  const xFor = (i: number) => (n <= 1 ? PAD_LEFT + (WIDTH - PAD_LEFT - PAD_RIGHT) / 2 : PAD_LEFT + (i / (n - 1)) * (WIDTH - PAD_LEFT - PAD_RIGHT))

  const linePath = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${yFor(d.cumulative)}`).join(' ')
  const areaPath = n === 0 ? '' : `${linePath} L ${xFor(n - 1)} ${yFor(0)} L ${xFor(0)} ${yFor(0)} Z`

  const ticks = niceTicks(domainMin - padded, domainMax + padded, 4)
  const last = data[n - 1]

  function handlePointer(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg || n === 0) return
    const rect = svg.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * WIDTH
    const fraction = (relX - PAD_LEFT) / (WIDTH - PAD_LEFT - PAD_RIGHT)
    const idx = Math.round(fraction * (n - 1))
    setHoverIndex(Math.max(0, Math.min(n - 1, idx)))
  }

  function handleKeyDown(e: React.KeyboardEvent<SVGSVGElement>) {
    if (n === 0) return
    if (e.key === 'ArrowRight') setHoverIndex((i) => Math.min(n - 1, (i ?? -1) + 1))
    if (e.key === 'ArrowLeft') setHoverIndex((i) => Math.max(0, (i ?? n) - 1))
    if (e.key === 'Escape') setHoverIndex(null)
  }

  const hovered = hoverIndex != null ? data[hoverIndex] : null
  const tooltipFlip = hoverIndex != null && hoverIndex / Math.max(1, n - 1) > 0.7

  return (
    <div className="viz-root">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-auto select-none"
        tabIndex={0}
        role="img"
        aria-label={`Equity curve, ${n} closed trades, ending at ${fmtMoney(last?.cumulative ?? 0)}`}
        onPointerMove={handlePointer}
        onPointerLeave={() => setHoverIndex(null)}
        onKeyDown={handleKeyDown}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD_LEFT}
              x2={WIDTH - PAD_RIGHT}
              y1={yFor(t)}
              y2={yFor(t)}
              stroke={t === 0 ? 'var(--baseline)' : 'var(--gridline)'}
              strokeWidth={1}
            />
            <text x={PAD_LEFT - 8} y={yFor(t)} textAnchor="end" dominantBaseline="middle" fontSize={10} fill="var(--text-secondary)">
              {fmtMoney(t)}
            </text>
          </g>
        ))}

        {n > 0 && <path d={areaPath} fill="var(--series-1)" opacity={0.1} stroke="none" />}
        {n > 0 && <path d={linePath} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />}

        {n > 0 && (
          <>
            <circle cx={xFor(n - 1)} cy={yFor(last.cumulative)} r={4} fill="var(--series-1)" stroke="var(--surface-1)" strokeWidth={2} />
            <text
              x={xFor(n - 1) - 6}
              y={yFor(last.cumulative) - 10}
              textAnchor="end"
              fontSize={11}
              fontWeight={600}
              fill="var(--text-primary)"
            >
              {fmtMoney(last.cumulative)}
            </text>
          </>
        )}

        {hovered && (
          <g>
            <line x1={xFor(hoverIndex!)} x2={xFor(hoverIndex!)} y1={PAD_TOP} y2={HEIGHT - PAD_BOTTOM} stroke="var(--baseline)" strokeWidth={1} />
            <circle cx={xFor(hoverIndex!)} cy={yFor(hovered.cumulative)} r={4} fill="var(--series-1)" stroke="var(--surface-1)" strokeWidth={2} />
          </g>
        )}
      </svg>

      {hovered && (
        <div
          className="mt-1 inline-flex flex-col rounded-lg px-2.5 py-1.5 text-xs shadow-md"
          style={{
            background: 'var(--surface-1)',
            border: '1px solid var(--gridline)',
            marginLeft: tooltipFlip ? undefined : `${(xFor(hoverIndex!) / WIDTH) * 100}%`,
            marginRight: tooltipFlip ? `${100 - (xFor(hoverIndex!) / WIDTH) * 100}%` : undefined,
            transform: tooltipFlip ? 'translateX(0)' : 'translateX(-10%)',
          }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>{format(parseISO(hovered.date), 'MMM d, h:mm a')}</span>
          <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {fmtMoney(hovered.cumulative)} total · trade {hovered.pnl >= 0 ? '+' : ''}
            {fmtMoney(hovered.pnl)}
          </span>
        </div>
      )}
    </div>
  )
}
