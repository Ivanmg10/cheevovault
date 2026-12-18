import type { ReactNode } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import type { MosaicGrid } from '@/types/achievementTable'
import type { GameSource } from '@/types/game'
import { mosaicFigure, type TableEntry } from '@/utils/achievementTable'
import CountHead from '@/components/count-head/CountHead'

const TONE = { hardcore: 'text-hardcore', softcore: 'text-softcore', main: 'text-text-main', muted: 'text-text-secondary' }

export default function AchievementTableMosaic<T>({ filtered, grouped, highlighted, source, onOpen, mosaic, id }: {
  filtered: TableEntry<T>[]
  grouped: boolean
  highlighted?: string | null
  source: GameSource
  onOpen: (id: string) => void
  mosaic: (grid: MosaicGrid<T>) => ReactNode
  id: string
}) {
  const { T, lang } = useLanguage()
  const entryOf = new Map(filtered.map((e) => [e.item, e]))
  const items = filtered.map((e) => e.item)
  const earned = (item: T) => entryOf.get(item)!.row.earned
  const parts = grouped ? [
    { id: 'unearned', items: items.filter((item) => !earned(item)) },
    { id: 'earned', items: items.filter(earned) },
  ].filter((part) => part.items.length > 0) : []

  const wrap = (key: string, list: ReactNode) => (
    <div className="flex flex-col gap-2.5 [&:not(:first-child)]:mt-5">
      <CountHead
        label={key === 'earned' ? T.gameInfoTable.filterEarned : T.gameInfoTable.filterUnearned}
        count={parts.find((part) => part.id === key)!.items.length}
      />
      {list}
    </div>
  )
  const grid = mosaic({
    items,
    anchor: (item) => entryOf.get(item)!.row.anchor,
    highlighted: (item) => highlighted === entryOf.get(item)!.row.id,
    onSelect: (item) => onOpen(entryOf.get(item)!.row.id),
    sections: grouped ? { split: () => parts, wrap } : undefined,
    figure: (item) => {
      const figure = mosaicFigure(entryOf.get(item)!.row, source, lang)
      return figure && <span className={TONE[figure.tone]}>{figure.text}</span>
    },
  })

  // BadgeGrid only wraps multiple sections, but the all filter always names its remaining group.
  return <div id={id} className="enter-rise">{parts.length === 1 ? wrap(parts[0].id, grid) : grid}</div>
}
