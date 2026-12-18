'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import { IconTrophy, IconX } from '@tabler/icons-react'
import type { GameSource } from '@/types/game'
import type { ShowcaseItem } from '@/utils/showcase'
import { useLanguage } from '@/context/LanguageContext'
import { TabMark } from '@/components/ui/Tabs'
import { SLOT, SQUARE } from './showcaseLayout'

const TINT: Record<GameSource, string> = { ra: 'bg-ra/15', steam: 'bg-steam/15', psn: 'bg-psn/20', xbox: 'bg-xbox/20' }

export default function ShowcaseTile({
  item,
  selected,
  onSelect,
  handle,
  onRemove,
}: {
  item: ShowcaseItem
  selected: boolean
  onSelect: () => void
  handle?: ReactNode
  onRemove?: () => void
}) {
  const { T } = useLanguage()

  return (
    <div className={`relative mx-auto ${SLOT}`}>
      <button type="button" aria-pressed={selected} onClick={onSelect} className="w-full flex flex-col items-center gap-2 rounded-tile focus-ring">
        <span className={`${SQUARE} ${TINT[item.source]} ${selected ? 'ring-2 ring-accent' : ''}`}>
          {item.badge ? (
            <Image
              src={item.badge} alt="" width={144} height={144} unoptimized
              className={`size-24 sm:size-28 uhd:size-36 max-w-[80%] max-h-[80%] rounded-tile object-cover ${item.source === 'ra' ? '[image-rendering:pixelated]' : ''}`}
            />
          ) : <IconTrophy size={40} aria-hidden="true" />}
        </span>
        <span className="text-sm font-bold line-clamp-2 text-center [overflow-wrap:anywhere]">
          <TabMark on={selected} /> {item.title}
        </span>
      </button>
      {handle && (
        <div className="absolute left-1.5 top-1.5 flex rounded-box-md bg-bg-card/90 [&>button]:p-1 any-pointer-coarse:[&>button]:p-3.5">
          {handle}
        </div>
      )}
      {onRemove && (
        <div className="absolute right-1.5 top-1.5 flex">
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
