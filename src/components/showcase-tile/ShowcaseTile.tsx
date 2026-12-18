'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { IconTrophy, IconX } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import { gameHref, PLATFORM_NAME } from '@/utils/gameRef'
import type { ShowcaseItem } from '@/utils/showcase'
import { formatDate } from '@/utils/dates'
import PlatformLogo from '@/components/platform-logo/PlatformLogo'
import type { GameSource } from '@/types/game'
import Facts from '@/components/ui/Facts'
import Kicker from '@/components/ui/Kicker'

const TINT: Record<GameSource, string> = { ra: 'bg-ra/15', steam: 'bg-steam/15', psn: 'bg-psn/20', xbox: 'bg-xbox/20' }

/**
 * One achievement of a showcase: its badge large, its name, its game (which it
 * opens) and when it was earned. On the user's own showcase it brings a
 * button to take it out and the grip to move it (`handle`); on someone's
 * profile, `subject` makes the game link open their progress.
 */
export default function ShowcaseTile({
  item,
  subject,
  onRemove,
  handle,
  featured = false,
}: {
  item: ShowcaseItem
  subject?: string | null
  onRemove?: () => void
  handle?: ReactNode
  featured?: boolean
}) {
  const { T, lang } = useLanguage()
  const date = formatDate(item.earnedAt, lang)

  const gameLink = (
    <Link
      href={gameHref(item.source, item.gameId, subject)}
      className="flex items-center gap-1 min-w-0 hover:text-text-main hover:underline rounded focus-ring"
    >
      <PlatformLogo source={item.source} size={10} label={PLATFORM_NAME[item.source]} />
      <span className="truncate">{item.gameTitle}</span>
    </Link>
  )

  return (
    <article className={featured
      ? 'relative h-full bg-bg-main rounded-tile ring-1 ring-accent/35 p-4 flex gap-4 sm:gap-5 items-center sm:items-stretch'
      : 'relative h-full bg-bg-main rounded-tile ring-1 ring-ink/5 p-3 flex flex-col items-center text-center gap-2 lg:flex-row lg:items-center lg:text-left lg:gap-3.5'
    }>
      <div className={`shrink-0 rounded-tile flex items-center justify-center ${TINT[item.source]} ${featured ? 'w-28 h-32 sm:w-56 sm:h-auto' : 'size-18 lg:size-24'}`}>
        {item.badge ? (
          <Image
            src={item.badge} alt="" width={featured ? 152 : 72} height={featured ? 152 : 72} unoptimized
            className={`rounded-tile object-cover ${featured ? 'size-22 sm:size-38' : 'size-14 lg:size-18'} ${item.source === 'ra' ? '[image-rendering:pixelated]' : ''}`}
          />
        ) : <IconTrophy size={featured ? 48 : 26} aria-hidden="true" />}
      </div>
      <div className={featured ? 'flex flex-col gap-2 min-w-0 flex-1 pr-12' : 'min-w-0 max-w-full flex flex-col gap-1 lg:pr-10'}>
        {featured && <Kicker as="span" size="sm" tone="accent">{T.showcase.featured}</Kicker>}
        <span className={featured
          ? 'font-display italic font-extrabold text-3xl sm:text-4xl leading-none line-clamp-2'
          : 'text-sm font-bold leading-tight line-clamp-2'
        }>{item.title}</span>
        {item.description && (
          <span className={featured ? 'text-sm text-text-main/80 line-clamp-3' : 'text-xs text-text-secondary line-clamp-2 max-lg:hidden'}>
            {item.description}
          </span>
        )}
        <div className="mt-auto flex flex-wrap items-center text-xs text-text-secondary min-w-0">
          <Facts items={[gameLink, date]} />
        </div>
      </div>
      {(handle || onRemove) && (
        <div className="absolute right-1.5 top-1.5 flex items-center gap-0.5">
          {handle}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`${T.showcase.remove}: ${item.title}`}
              className="relative tap-target p-1 rounded-box-md text-text-secondary hover:text-text-main hover:bg-ink/10 transition-colors focus-ring"
            >
              <IconX size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </article>
  )
}
