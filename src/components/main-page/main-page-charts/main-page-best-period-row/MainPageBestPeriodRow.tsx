import RecordBars, { type RecordBarHit } from '@/components/ui/RecordBars'
import Spinner from '@/components/ui/Spinner'

/**
 * One record of the best-performance card on one line: the period and when it was, the last periods as bars
 * against it (`recent`, the current one last), and the record itself. With `onClick` the whole row opens the record's
 * achievements (`busy` puts a spinner beside the figure while they load), except the bars: each says its own period
 * when looked at (`hit`) and opens that one.
 */
export default function MainPageBestPeriodRow({
  label,
  when,
  value,
  record,
  recent,
  aria,
  hit,
  onClick,
  busy,
}: {
  label: string
  when: string
  /** The record, written. */
  value: string
  record: number
  recent: number[]
  /** The record in words, for a screen reader. */
  aria: string
  hit?: (i: number) => RecordBarHit
  onClick?: () => void
  busy?: boolean
}) {
  const name = (
    <span className="flex w-[5.75rem] shrink-0 flex-col gap-px">
      <span className="text-xs font-bold text-text-main">{label}</span>
      <span className="truncate text-[11px] text-text-secondary">{when}</span>
    </span>
  )
  return (
    <div className={`relative w-full bg-bg-main rounded-box px-2.5 py-2 flex items-center gap-2.5 text-left ${onClick ? 'hover:bg-bg-tertiary transition-colors' : ''}`}>
      {onClick ? (
        // The button's area is the whole row (its ::after); the bars sit above it with their own clicks.
        <button type="button" onClick={onClick} aria-label={aria} aria-busy={busy || undefined} className="text-left cursor-pointer focus-ring rounded-box after:absolute after:inset-0 after:content-['']">
          {name}
        </button>
      ) : (
        <span role="group" aria-label={aria}>
          {name}
        </span>
      )}
      <span className="relative z-10 flex flex-1 min-w-0">
        <RecordBars values={recent} record={record} label={label} hit={hit} />
      </span>
      <span className="flex min-w-[3.25rem] items-center justify-end gap-1.5">
        {busy && <Spinner size="sm" />}
        <span className="font-display italic font-extrabold text-2xl leading-none tabular-nums text-text-main">{value}</span>
      </span>
    </div>
  )
}
