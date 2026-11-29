import { ReactNode } from 'react'
import Kicker from '@/components/ui/Kicker'
import Spinner from '@/components/ui/Spinner'

export type PeriodTone = 'purple' | 'yellow' | 'red'

const TONES: Record<PeriodTone, { text: string; chip: string; ring: string }> = {
  purple: { text: 'text-best-period', chip: 'bg-best-period-soft/15 text-best-period', ring: 'focus-visible:ring-best-period-soft/70' },
  yellow: { text: 'text-hardcore', chip: 'bg-hardcore/15 text-hardcore', ring: 'focus-visible:ring-hardcore/70' },
  red: { text: 'text-danger', chip: 'bg-danger/15 text-danger', ring: 'focus-visible:ring-danger/70' },
}

const BOX = 'w-full bg-bg-main rounded-box px-3 py-2.5 flex items-center gap-3 text-left'

/**
 * One period in the best-performance card: an icon, the period and when it
 * was, and its total on the right. With `onClick` it is a button that opens
 * the period's achievements (`busy` puts a spinner where the unit is while
 * they load); without it the period is only shown, as a plain box.
 */
export default function MainPageBestPeriodRow({
  label,
  tone,
  icon,
  value,
  unit,
  when,
  onClick,
  busy,
}: {
  label: string
  tone: PeriodTone
  icon: ReactNode
  value: string
  unit: string
  when: string
  onClick?: () => void
  busy?: boolean
}) {
  const t = TONES[tone]
  const content = (
    <>
      <span className={`w-8 h-8 rounded-box flex items-center justify-center shrink-0 ${t.chip}`} aria-hidden="true">
        {icon}
      </span>
      <span className="flex flex-col min-w-0 flex-1 gap-0.5">
        <Kicker as="span" tone="inherit" className={t.text}>{label}</Kicker>
        <span className="text-xs text-text-secondary truncate">{when}</span>
      </span>
      <span className="flex items-baseline gap-1 shrink-0">
        <span className={`text-xl font-bold tabular-nums ${t.text}`}>{value}</span>
        {busy ? <Spinner size="sm" className={t.text} /> : <span className="text-[10px] text-text-secondary">{unit}</span>}
      </span>
    </>
  )
  if (!onClick) return <div className={BOX}>{content}</div>
  return (
    <button
      onClick={onClick}
      aria-busy={busy || undefined}
      className={`${BOX} cursor-pointer hover:bg-bg-card transition-colors focus-visible:outline-none focus-visible:ring-2 ${t.ring}`}
    >
      {content}
    </button>
  )
}
