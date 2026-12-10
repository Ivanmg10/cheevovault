import type { CSSProperties } from 'react'
import DataBar from './DataBar'

/**
 * The last periods against the record (the best day of the last 30, of the last 16 weeks…): one upright bar each,
 * oldest first, the current one last and outlined in the accent; a bar that equals the record is in the accent, and
 * a dashed line marks the record's height. Decorative: the row it sits in says the record in words.
 */
export default function RecordBars({ values, record }: { values: number[]; record: number }) {
  const top = Math.max(record, ...values, 1)
  const last = values.length - 1
  return (
    <span aria-hidden="true" className="relative flex h-[30px] flex-1 min-w-0 items-end gap-px shadow-hairline-b">
      {record > 0 && <span className="absolute inset-x-0 border-t border-dashed border-accent/60" style={{ bottom: `${(record / top) * 100}%` }} />}
      {values.map((v, i) => (
        <span key={i} className="flex h-full flex-1 min-w-0 items-end">
          <DataBar
            share={v / top}
            axis="y"
            min={v > 0 || i === last ? 2 : 0}
            grow
            tone={v > 0 && v >= record ? 'accent' : i === last ? 'soft' : 'muted'}
            className={`w-full ${i === last ? 'ring-1 ring-inset ring-accent' : ''}`}
            style={{ '--i': Math.min(i, 12) } as CSSProperties}
          />
        </span>
      ))}
    </span>
  )
}
