'use client'

import type { CSSProperties } from 'react'
import { SLANT_PLATE } from '@/components/ui/shape'
import { useLanguage } from '@/context/LanguageContext'
import { formatDay } from '@/utils/dates'
import { streakInk, streakTier } from '@/utils/streakTier'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import { WRAP_BIG, WRAP_LINE } from '../wrapStyles'

/**
 * "Your longest streak": the days on a slanted plate in the streak's own tier colour (never the year's), as everywhere a
 * streak is coloured. The streak is the player's own mark, so it leans; the text stays upright.
 */
export default function WrapStreak({ view, wide = false }: { view: WrapView; wide?: boolean }) {
  const { T, lang } = useLanguage()
  const streak = view.year.streak
  if (!streak) return null
  const tier = streakTier(streak.days)

  return (
    <WrapBlock kicker={T.wrap.rhythm.streak} wide={wide}>
      <span
        data-tier={tier.id}
        className={`${SLANT_PLATE} before:bg-(--plate) self-start inline-flex items-center px-[0.34em] py-[0.06em] ${WRAP_BIG} enter-rise`}
        style={{ '--plate': `rgb(${tier.color} / 0.16)`, color: streakInk(tier) } as CSSProperties}
      >
        {plural(streak.days, T.plurals.days, lang)}
      </span>
      <p className={WRAP_LINE}>{fill(T.wrap.rhythm.streakLine, { from: formatDay(streak.start, lang), to: formatDay(streak.end, lang) })}</p>
    </WrapBlock>
  )
}
