import type { CSSProperties, ReactNode } from 'react'

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-3 flex items-start justify-between">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm opacity-50 mt-0.5">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

export function Card({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div
      style={style}
      className={`rounded-[28px] bg-white dark:bg-neutral-900/60 border border-black/5 dark:border-white/10 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.08)] dark:shadow-none ${className}`}
    >
      {children}
    </div>
  )
}

export function EmptyState({ text, icon = '📈' }: { text: string; icon?: string }) {
  return (
    <div className="text-center py-10 px-4">
      <div className="h-12 w-12 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-xl mx-auto mb-3">{icon}</div>
      <p className="text-sm opacity-50">{text}</p>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium opacity-50 mb-1.5">{label}</span>
      {children}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl bg-black/5 dark:bg-white/10 border border-transparent focus:border-black/20 dark:focus:border-white/30 outline-none px-3 py-2.5 text-[15px] tabular-nums'

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'red' | 'amber' }) {
  const tones: Record<string, string> = {
    neutral: 'bg-black/5 dark:bg-white/10 opacity-70',
    green: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    red: 'bg-red-500/15 text-red-600 dark:text-red-400',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  }
  return <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${tones[tone]}`}>{children}</span>
}
