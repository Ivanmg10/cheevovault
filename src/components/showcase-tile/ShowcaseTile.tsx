'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { IconTrophy, IconX } from '@tabler/icons-react'
import type { ShowcaseItem } from '@/utils/showcase'
import { useLanguage } from '@/context/LanguageContext'
import { formatDate } from '@/utils/dates'
import { gameHref, PLATFORM_NAME } from '@/utils/gameRef'
import PlatformLogo from '@/components/platform-logo/PlatformLogo'
import { GROW } from './showcaseLayout'

export default function ShowcaseTile({
  item,
  subject,
  handle,
  showControls,
  onRemove,
}: {
  item: ShowcaseItem
  subject?: string | null
  showControls?: boolean
  handle?: ReactNode
  onRemove?: () => void
}) {
  const { T, lang } = useLanguage()

  const controls = showControls ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:pointer-events-none pointer-coarse:group-focus-within:pointer-events-auto'

  return (
    <div className="group relative h-full w-full">
      <article className={`relative h-full w-full bg-bg-main rounded-tile p-3 flex flex-col items-center gap-2 text-center ring-1 ring-ink/5 ${GROW}`}>
        {item.badge ? (
          <Image
            src={item.badge} alt="" width={64} height={64} unoptimized
            className={`mt-1 w-16 h-16 shrink-0 rounded-tile object-cover shadow-lg shadow-black/30 ${item.source === 'ra' ? '[image-rendering:pixelated]' : ''}`}
          />
        ) : (
          <span aria-hidden="true" className="mt-1 w-16 h-16 shrink-0 rounded-tile bg-ink/10 flex items-center justify-center text-text-secondary">
            <IconTrophy size={26} aria-hidden="true" />
          </span>
        )}
        <span className="text-sm font-bold leading-tight line-clamp-2 min-h-[2.5em] [overflow-wrap:anywhere]">
          {item.title}
        </span>
        <footer className="mt-auto w-full pt-2 shadow-hairline-t flex flex-col items-center gap-0.5 min-w-0">
          <Link
            href={gameHref(item.source, item.gameId, subject)}
            className="flex items-center gap-1 max-w-full text-xs leading-none text-text-secondary hover:text-text-main hover:underline rounded focus-ring"
          >
            <PlatformLogo source={item.source} size={10} label={PLATFORM_NAME[item.source]} />
            <span className="truncate">{item.gameTitle}</span>
          </Link>
          <span className="text-[11px] leading-none text-text-secondary tabular-nums">{formatDate(item.earnedAt, lang)}</span>
        </footer>
        {item.description && <span className="sr-only">{item.description}</span>}
      </article>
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
