import DataBar from '@/components/ui/DataBar'

export type ChartRow = { key: string; label: string; share: number; value: string; tone: 'ra' | 'steam' | 'psn' | 'xbox' | 'muted' }

/**
 * Horizontal bars, one row each: the name, a bar as long as its share (upright, as data: `DataBar`) and its value.
 * The rows share the room the card has, spread from top to bottom, and the whole is one image for a screen reader.
 */
export default function CollectionRows({ rows, label }: { rows: ChartRow[]; label: string }) {
  return (
    <ul role="img" aria-label={label} className="flex-1 flex flex-col justify-around gap-1.5">
      {rows.map((row) => (
        <li key={row.key} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-2 text-[0.6875rem]">
          <span className="truncate text-text-main">{row.label}</span>
          <DataBar share={row.share} track tone={row.tone} min={2} className="h-2" />
          <span className="min-w-6 text-right font-bold tabular-nums text-text-main">{row.value}</span>
        </li>
      ))}
    </ul>
  )
}
