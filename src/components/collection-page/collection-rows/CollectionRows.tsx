import type { ReactNode } from 'react'
import ChartTip, { ChartHits } from '@/components/ui/ChartTip'
import DataBar from '@/components/ui/DataBar'

export type ChartRow = {
  key: string
  label: string
  share: number
  value: string
  tone: 'ra' | 'steam' | 'psn' | 'xbox' | 'muted'
  /** What the row is, in a line, for a screen reader ("Steam: 2"). */
  name: string
  /** What its tooltip shows. */
  tip: ReactNode
}

/**
 * Horizontal bars, one row each: the name, a bar as long as its share (upright, as data: `DataBar`) and its value.
 * The rows share the room the card has, spread from top to bottom; each is a hit (`ChartTip`: hover, focus or a tap shows
 * its tooltip) and the whole is one group for a screen reader.
 */
export default function CollectionRows({ rows, label }: { rows: ChartRow[]; label: string }) {
  return (
    <ChartHits label={label} className="flex-1 flex flex-col justify-around gap-1.5">
      {rows.map((row, i) => (
        <ChartTip key={row.key} label={row.name} tip={row.tip} index={i} className="relative tap-target grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-2 text-[0.6875rem]">
          <span className="truncate text-text-main">{row.label}</span>
          <DataBar share={row.share} track grow tone={row.tone} min={2} className="h-2" />
          <span className="min-w-6 text-right font-bold tabular-nums text-text-main">{row.value}</span>
        </ChartTip>
      ))}
    </ChartHits>
  )
}
