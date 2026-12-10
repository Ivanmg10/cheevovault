import RecordBars from '@/components/ui/RecordBars'
import Spinner from '@/components/ui/Spinner'

const BOX = 'w-full bg-bg-main rounded-box px-2.5 py-2 flex items-center gap-2.5 text-left'

/**
 * One record of the best-performance card on one line: the period and when it was, the last periods as bars
 * against it (`recent`, the current one last), and the record itself. With `onClick` it is a button that opens
 * the period's achievements (`busy` puts a spinner beside the figure while they load); without it, a plain box.
 */
export default function MainPageBestPeriodRow({
  label,
  when,
  value,
  record,
  recent,
  aria,
  onClick,
  busy,
}: {
  label: string
  when: string
  /** The record, written. */
  value: string
  record: number
  recent: number[]
  /** The whole row in words, for a screen reader. */
  aria: string
  onClick?: () => void
  busy?: boolean
}) {
  const content = (
    <>
      <span className="flex w-[5.75rem] shrink-0 flex-col gap-px">
        <span className="text-xs font-bold text-text-main">{label}</span>
        <span className="truncate text-[11px] text-text-secondary">{when}</span>
      </span>
      <RecordBars values={recent} record={record} />
      <span className="flex min-w-[3.25rem] items-center justify-end gap-1.5">
        {busy && <Spinner size="sm" />}
        <span className="font-display italic font-extrabold text-2xl leading-none tabular-nums text-text-main">{value}</span>
      </span>
    </>
  )
  if (!onClick) {
    return (
      <div role="group" aria-label={aria} className={BOX}>
        {content}
      </div>
    )
  }
  return (
    <button type="button" onClick={onClick} aria-label={aria} aria-busy={busy || undefined} className={`${BOX} cursor-pointer hover:bg-bg-tertiary transition-colors focus-ring`}>
      {content}
    </button>
  )
}
