'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import { IconTrophy, IconX } from '@tabler/icons-react'
import type { GameSource } from '@/types/game'
import type { ShowcaseItem } from '@/utils/showcase'
import { useLanguage } from '@/context/LanguageContext'
import { TabMark } from '@/components/ui/Tabs'
import { GROW, SLOT, SQUARE } from './showcaseLayout'

const TINT: Record<GameSource, string> = { ra: 'bg-ra/15', steam: 'bg-steam/15', psn: 'bg-psn/20', xbox: 'bg-xbox/20' }

export default function ShowcaseTile({
  item,
  selected,
  onSelect,
  handle,
  showControls,
  onRemove,
}: {
  item: ShowcaseItem
  selected: boolean
  onSelect: () => void
  showControls?: boolean
  handle?: ReactNode
  onRemove?: () => void
}) {
  const { T } = useLanguage()

  const controls = showControls ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:pointer-events-none pointer-coarse:group-focus-within:pointer-events-auto'

  return (
    <div className={`group relative mx-auto ${SLOT}`}>
      <button type="button" aria-pressed={selected} onClick={onSelect} className="w-full flex flex-col items-center gap-2 rounded-tile focus-ring">
        <span className={`${SQUARE} ${GROW} ${handle ? 'group-focus-within:scale-105' : ''} ${TINT[item.source]} ${selected ? 'ring-2 ring-accent' : ''}`}>
          {item.badge ? (
            <Image
              src={item.badge} alt="" width={112} height={112} unoptimized
              className={`size-20 sm:size-24 uhd:size-28 max-w-[80%] max-h-[80%] rounded-tile object-cover ${item.source === 'ra' ? '[image-rendering:pixelated]' : ''}`}
            />
          ) : <IconTrophy size={40} aria-hidden="true" />}
        </span>
        <span className="text-sm font-bold line-clamp-2 text-center [overflow-wrap:anywhere]">
          <TabMark on={selected} /> {item.title}
        </span>
      </button>
      {handle && (
        <div className={`absolute left-1.5 top-1.5 flex rounded-box-md bg-bg-card/90 [&>button]:p-1 any-pointer-coarse:[&>button]:p-3.5 transition-opacity ${controls}`}>
          {handle}
        </div>
      )}
      {onRemove && (
        <div className={`absolute right-1.5 top-1.5 flex transition-opacity ${controls}`}>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`${T.showcase.remove}: ${item.title}`}
            className="relative tap-target p-1 rounded-box-md bg-bg-card/90 text-text-secondary hover:text-text-main transition-colors focus-ring"
          >
            <IconX size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
