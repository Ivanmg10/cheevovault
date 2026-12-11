import type { ReactNode } from 'react'
import ChartTip, { ChartHits } from '@/components/ui/ChartTip'
import DataBar from '@/components/ui/DataBar'

export type CollectionBar = {
  key: string | number
  label: string
  count: number
  accent?: boolean
  /** What the bar is, in a line, for a screen reader ("April: 2"). */
  name: string
  /** What its tooltip shows. */
  tip: ReactNode
}

/**
 * A little column chart: a bar per entry on a base line, its count above it and its label under it. Upright, as data
 * (`DataBar`); the bars grow from their base as the chart is scrolled to, one after another. Each bar is a hit (`ChartTip`):
 * hover, focus or a tap shows its tooltip. The whole is one group for a screen reader (`label`).
 * `fill` lets it take the room its card has left (never less than the usual height), so a card stretched by its row
 * has no blank inside.
 */
export default function CollectionBars({ bars, label, fill = false }: { bars: CollectionBar[]; label: string; fill?: boolean }) {
  const max = Math.max(1, ...bars.map((b) => b.count))
  return (
    <div className={`flex flex-col gap-1.5 ${fill ? 'flex-1' : ''}`}>
      <ChartHits label={label} className={`flex items-end gap-2 shadow-hairline-b ${fill ? 'flex-1 min-h-32' : 'h-32'}`}>
        {bars.map(({ key, count, accent, name, tip }, i) => (
          <ChartTip key={key} label={name} tip={tip} index={i} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1">
            <span className="text-[0.6875rem] font-bold tabular-nums text-text-main">{count || ''}</span>
            <DataBar axis="y" share={count / max} min={count ? 4 : 2} tone={accent ? 'accent' : 'muted'} grow className="w-full max-w-11" />
          </ChartTip>
        ))}
      </ChartHits>
      <div aria-hidden="true" className="flex gap-2">
        {bars.map(({ key, label: text }) => (
          <span key={key} className="flex-1 min-w-0 text-center text-[0.6875rem] text-text-secondary whitespace-nowrap">{text}</span>
        ))}
      </div>
    </div>
  )
}
