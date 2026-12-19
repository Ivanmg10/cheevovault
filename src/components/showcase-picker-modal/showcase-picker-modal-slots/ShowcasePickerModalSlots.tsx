'use client'

import Image from 'next/image'
import { IconPlus, IconTrophy } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import type { ShowcaseEntry, ShowcaseItem } from '@/utils/showcase'

function Badge({ entry }: { entry: Pick<ShowcaseEntry, 'badge'> }) {
  return entry.badge ? (
    <Image src={entry.badge} alt="" width={48} height={48} unoptimized className="size-full rounded-tile object-cover" />
  ) : (
    <span aria-hidden="true" className="size-full rounded-tile bg-ink/10 flex items-center justify-center text-text-secondary">
      <IconTrophy size={20} />
    </span>
  )
}

export default function ShowcasePickerModalSlots({
  cells,
  draft,
  active,
  onSelect,
}: {
  cells: (ShowcaseItem | null)[]
  draft: (ShowcaseEntry | null)[]
  active: number
  onSelect: (slot: number) => void
}) {
  const { T } = useLanguage()

  return (
    <ul aria-label={T.showcase.slotsLabel} className="flex flex-wrap items-center gap-2 mr-auto">
      {cells.map((item, slot) => {
        const entry = draft[slot] ?? item
        const title = entry ? T.showcase.replaceThis.replace('{title}', entry.title) : T.showcase.addSlot
        const ring = active === slot
          ? 'ring-2 ring-text-main ring-offset-2 ring-offset-bg-header'
          : draft[slot] ? 'ring-2 ring-accent' : item ? 'ring-1 ring-ink/15' : ''
        return (
          <li key={slot}>
            <button
              type="button"
              aria-pressed={slot === active}
              title={title}
              aria-label={title}
              onClick={() => onSelect(slot)}
              className={`flex size-12 items-center justify-center rounded-tile focus-ring ${ring} ${entry ? '' : 'border-2 border-dashed border-ink/20'}`}
            >
              {entry ? (
                <span className={`size-full ${draft[slot] ? '' : 'opacity-60'}`}><Badge entry={entry} /></span>
              ) : <IconPlus size={16} aria-hidden="true" />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
