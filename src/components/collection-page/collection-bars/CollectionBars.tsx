import DataBar from '@/components/ui/DataBar'

/**
 * A little column chart: a bar per entry on a base line, its count above it and its label under it. Upright, as data
 * (`DataBar`); the bars grow from their base as they enter. The whole is one image for a screen reader (`label`).
 * `fill` lets it take the room its card has left (never less than the usual height), so a card stretched by its row
 * has no blank inside.
 */
export default function CollectionBars({ bars, label, fill = false }: { bars: { key: string | number; label: string; count: number; accent?: boolean }[]; label: string; fill?: boolean }) {
  const max = Math.max(1, ...bars.map((b) => b.count))
  return (
    <div className={`flex flex-col gap-1.5 ${fill ? 'flex-1' : ''}`}>
      <div role="img" aria-label={label} className={`flex items-end gap-2 shadow-hairline-b ${fill ? 'flex-1 min-h-32' : 'h-32'}`}>
        {bars.map(({ key, count, accent }) => (
          <div key={key} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1">
            <span className="text-[0.6875rem] font-bold tabular-nums text-text-main">{count || ''}</span>
            <DataBar axis="y" share={count / max} min={count ? 4 : 2} tone={accent ? 'accent' : 'muted'} grow className="w-full max-w-11" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex gap-2">
        {bars.map(({ key, label: text }) => (
          <span key={key} className="flex-1 min-w-0 text-center text-[0.6875rem] text-text-secondary whitespace-nowrap">{text}</span>
        ))}
      </div>
    </div>
  )
}
