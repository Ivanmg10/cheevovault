'use client'

import Image from 'next/image'
import { IconPlus, IconReplace, IconTrophy, IconX } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import { SHOWCASE_MAX, showcaseKey, type ShowcaseEntry, type ShowcaseItem } from '@/utils/showcase'
import DropSlot from '@/components/ui/DropSlot'

const SLOT = 'size-12'

function Badge({ entry }: { entry: Pick<ShowcaseEntry, 'badge'> }) {
  return entry.badge ? (
    <Image src={entry.badge} alt="" width={48} height={48} unoptimized className="size-full rounded-tile object-cover" />
  ) : (
    <span aria-hidden="true" className="size-full rounded-tile bg-ink/10 flex items-center justify-center text-text-secondary">
      <IconTrophy size={20} />
    </span>
  )
}

/**
 * The showcase's places, drawn: what it already holds shows as taken, each achievement picked fills the next
 * place and can be taken out, and the places left are empty (the way back to the games, to pick more).
 */
export default function ShowcasePickerModalSlots({
  taken,
  replacing,
  onReplace,
  picked,
  onRemove,
  onBrowse,
}: {
  /** What the showcase holds already. */
  taken: ShowcaseItem[]
  replacing: number[]
  onReplace: (id: number) => void
  picked: ShowcaseEntry[]
  onRemove: (entry: ShowcaseEntry) => void
  /** An empty place was clicked: back to the games. */
  onBrowse: () => void
}) {
  const { T } = useLanguage()
  const empty = Math.max(0, SHOWCASE_MAX - taken.length - picked.length)

  return (
    <ul aria-label={T.showcase.slotsLabel} className="flex flex-wrap items-center gap-2 mr-auto">
      {taken.map((entry) => {
        const marked = replacing.includes(entry.id)
        const title = T.showcase.replaceThis.replace('{title}', entry.title)
        return (
          <li key={showcaseKey(entry)} className={SLOT}>
            <button
              type="button" aria-pressed={marked} title={title}
              aria-label={title}
              onClick={() => onReplace(entry.id)}
              className={`relative block size-full rounded-tile focus-ring ${marked ? 'border-2 border-dashed border-accent' : 'ring-1 ring-ink/15'}`}
            >
              <span className={`block size-full ${marked ? 'opacity-30' : 'opacity-60'}`}><Badge entry={entry} /></span>
              {marked && <IconReplace aria-hidden="true" className="absolute inset-0 m-auto text-accent" />}
            </button>
          </li>
        )
      })}
      {picked.map((entry) => (
        <li key={showcaseKey(entry)} className={`${SLOT} relative`}>
          <button
            type="button"
            onClick={() => onRemove(entry)}
            aria-label={T.showcase.removePick.replace('{title}', entry.title)}
            title={entry.title}
            className="group block size-full rounded-tile ring-2 ring-accent focus-ring"
          >
            <Badge entry={entry} />
            <span aria-hidden="true" className="absolute inset-0 rounded-tile bg-bg-main/70 flex items-center justify-center text-text-main opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
              <IconX size={16} />
            </span>
          </button>
        </li>
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <li key={`empty-${i}`} className={SLOT}>
          <DropSlot label={T.showcase.addSlot} onClick={onBrowse}>
            <IconPlus size={16} aria-hidden="true" />
          </DropSlot>
        </li>
      ))}
    </ul>
  )
}
