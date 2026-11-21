'use client'

import { useId, type ReactNode } from 'react'
import PlatformLogo from '@/components/platform-logo/PlatformLogo'
import Facts from '@/components/ui/Facts'
import Kicker from '@/components/ui/Kicker'
import Tag from '@/components/ui/Tag'
import { SURFACE } from '@/components/ui/surface'
import { PLATFORM_NAME } from '@/utils/gameRef'
import type { GameSource } from '@/types/game'
import { WRAP_BIG, WRAP_TITLE } from '../wrapStyles'

/**
 * One block of the wrap page: a card with its kicker (a platform's chip first, joined by the mark, in a platform's
 * chapter), an optional title in the display italic, and the block's own content. `wide` takes both columns of the
 * grid it sits in (most do); a narrow block shares a row with another, and the row's cards are one height.
 */
export default function WrapBlock({
  kicker,
  source,
  title,
  size = 'title',
  wide = true,
  className = '',
  children,
}: {
  kicker: string
  source?: GameSource
  title?: ReactNode
  /** `big`: the title is a number that is the block's point (a streak, the year's total). */
  size?: 'title' | 'big'
  wide?: boolean
  /** Layout only. */
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={`${SURFACE} min-w-0 p-5 sm:p-7 uhd:p-10 flex flex-col justify-center gap-4 ${wide ? 'xl:col-span-2' : ''} ${className}`}>
      <header className="flex flex-col gap-3 min-w-0">
        {source ? (
          <p className="flex flex-wrap items-center">
            <Facts
              items={[
                <Tag key="platform" tone="surface" size="lg" className="gap-1.5">
                  <PlatformLogo source={source} size={14} />
                  {PLATFORM_NAME[source]}
                </Tag>,
                <Kicker key="kicker" id={id} as="span" tone="muted" size="sm">{kicker}</Kicker>,
              ]}
            />
          </p>
        ) : (
          <Kicker id={id} tone="accent" size="sm">{kicker}</Kicker>
        )}
        {title && <h3 className={size === 'big' ? `${WRAP_BIG} flex flex-wrap items-baseline gap-x-5` : WRAP_TITLE}>{title}</h3>}
      </header>
      {children}
    </section>
  )
}
