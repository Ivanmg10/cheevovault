import type { CSSProperties, ReactNode } from 'react'
import DataBar from './DataBar'
import ChartTip, { ChartHits } from './ChartTip'

/** A bar's hit: what it says when looked at, and what a click on it does (none: it is only a picture that speaks). */
export type RecordBarHit = { label: string; tip: ReactNode; onClick?: () => void }

/**
 * The last periods against the record (the best day of the last 30, of the last 16 weeks…): one upright bar each,
 * oldest first, the current one last and outlined in the accent; a bar that equals the record is in the accent, and
 * a dashed line marks the record's height. Decorative by itself; with `hit` every bar is a hit across the whole height
 * that says its period and, with an `onClick`, opens it. `label` names the row of hits.
 */
export default function RecordBars({ values, record, label, hit }: { values: number[]; record: number; label?: string; hit?: (i: number) => RecordBarHit }) {
  const top = Math.max(record, ...values, 1)
  const last = values.length - 1
  const bar = (v: number, i: number) => (
    <DataBar
      share={v / top}
      axis="y"
      min={v > 0 || i === last ? 2 : 0}
      grow
      tone={v > 0 && v >= record ? 'accent' : i === last ? 'soft' : 'muted'}
      className={`w-full ${i === last ? 'ring-1 ring-inset ring-accent' : ''}`}
      style={{ '--i': Math.min(i, 12) } as CSSProperties}
    />
  )
  const line = record > 0 && <span aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-accent/60 pointer-events-none" style={{ bottom: `${(record / top) * 100}%` }} />
  const box = 'relative flex h-[30px] flex-1 min-w-0 items-end gap-px shadow-hairline-b'

  if (!hit) {
    return (
      <span aria-hidden="true" className={box}>
        {line}
        {values.map((v, i) => (
          <span key={i} className="flex h-full flex-1 min-w-0 items-end">
            {bar(v, i)}
          </span>
        ))}
      </span>
    )
  }
  return (
    <ChartHits label={label ?? ''} className={box}>
      {line}
      {values.map((v, i) => {
        const h = hit(i)
        return (
          <ChartTip key={i} index={i} label={h.label} tip={h.tip} as={h.onClick ? 'button' : 'div'} onClick={h.onClick} className={`flex h-full flex-1 min-w-0 items-end ${h.onClick ? 'cursor-pointer' : ''}`}>
            {bar(v, i)}
          </ChartTip>
        )
      })}
    </ChartHits>
  )
}
