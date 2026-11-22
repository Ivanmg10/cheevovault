'use client'

import { useContext, type CSSProperties } from 'react'
import Figure from '@/components/ui/Figure'
import PlatformLogo from '@/components/platform-logo/PlatformLogo'
import { SLANT_PLATE } from '@/components/ui/shape'
import { useLanguage } from '@/context/LanguageContext'
import { formatDay } from '@/utils/dates'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { streakInk, streakTier } from '@/utils/streakTier'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import { WrapStoryContext } from '../wrap-block/WrapStoryContext'
import { WRAP_BIG, WRAP_LINE } from '../wrapStyles'

/**
 * "Your longest streak": the days on a slanted plate in the streak's own tier colour (never the year's), as everywhere a
 * streak is coloured. The streak is the player's own mark, so it leans; the text stays upright. Under it, each platform's own
 * longest streak (when there are two or more) and the year's days with an achievement, so the card holds as much as the one beside it.
 * With room (the story, or a card the width of the page) those sit in a second column beside the days, from lg: a row with
 * the figure alone left half the screen empty.
 */
export default function WrapStreak({ view, wide = false }: { view: WrapView; wide?: boolean }) {
  const { T, lang } = useLanguage()
  const streak = view.year.streak
  if (!streak) return null
  const tier = streakTier(streak.days)

  const roomy = useContext(WrapStoryContext) || wide
  const side = roomy ? 'lg:pt-0 lg:shadow-none lg:pl-10 lg:border-l lg:border-hairline' : ''
  const row = roomy ? 'text-sm lg:text-lg' : 'text-sm'

  return (
    <WrapBlock kicker={T.wrap.rhythm.streak} wide={wide}>
      <div className={roomy ? 'grid gap-6 lg:grid-cols-[auto_1fr] lg:gap-0 lg:items-center' : 'flex flex-col gap-4'}>
        <div className={`flex flex-col gap-4 min-w-0 ${roomy ? 'lg:pr-10' : ''}`}>
          <span
            data-tier={tier.id}
            className={`${SLANT_PLATE} before:bg-(--plate) self-start inline-flex items-center px-[0.34em] py-[0.06em] ${WRAP_BIG} enter-rise`}
            style={{ '--plate': `rgb(${tier.color} / 0.16)`, color: streakInk(tier) } as CSSProperties}
          >
            {plural(streak.days, T.plurals.days, lang)}
          </span>
          <p className={WRAP_LINE}>{fill(T.wrap.rhythm.streakLine, { from: formatDay(streak.start, lang), to: formatDay(streak.end, lang) })}</p>
        </div>
        <div className={`flex flex-col gap-5 min-w-0 pt-4 shadow-hairline-t ${side}`}>
          {view.streakBy.length > 1 && (
            <div className="flex flex-col gap-2">
              <p className="text-[0.8125rem] font-bold text-text-secondary">{T.wrap.rhythm.streakBy}</p>
              <ul className="enter-rows flex flex-col gap-1.5">
                {view.streakBy.map((s) => (
                  <li key={s.source} className={`flex flex-wrap items-baseline gap-x-3 ${row}`}>
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <PlatformLogo source={s.source} size={14} />
                      {PLATFORM_NAME[s.source]}
                    </span>
                    <span className="font-bold tabular-nums" style={{ color: streakInk(streakTier(s.days)) }}>{plural(s.days, T.plurals.days, lang)}</span>
                    <span className="text-text-secondary">{fill(T.wrap.rhythm.streakLine, { from: formatDay(s.start, lang), to: formatDay(s.end, lang) })}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Figure look="display" label={T.wrap.rhythm.activeDays} value={view.year.activeDays} />
        </div>
      </div>
    </WrapBlock>
  )
}
