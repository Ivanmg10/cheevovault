'use client'

import Facts from '@/components/ui/Facts'
import { useLanguage } from '@/context/LanguageContext'
import { formatDay } from '@/utils/dates'
import { plural } from '@/utils/utils'
import { fill, spanText } from '@/utils/wrapText'
import { hoursOf } from '@/utils/wrapYear'
import type { WrapView } from '@/utils/wrapView'
import type { WrapGame } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'
import WrapCover from '../wrap-cover/WrapCover'
import { WRAP_LINE } from '../wrapStyles'

/**
 * Your game of the year, by achievements or by hours: its cover at its natural ratio, the figure, and the games that follow.
 * By hours it says since when the hours are counted when they began part way through the year (the hours are only kept from
 * the day the history started on the player's account).
 */
export default function WrapGameOfYear({ view, by }: { view: WrapView; by: 'achievements' | 'hours' }) {
  const { T, lang } = useLanguage()
  const picked = by === 'achievements' ? view.byAchievements : view.byHours
  if (!picked) return null
  const { game, next } = picked
  const hours = by === 'hours'
  const hoursText = (g: WrapGame) => fill(T.wrap.hoursShort, { n: hoursOf(g.minutes ?? 0).toLocaleString(lang) })
  const span = view.byAchievements?.span
  const since = view.byHours?.since

  return (
    <WrapBlock kicker={hours ? T.wrap.games.byHours : T.wrap.games.byAchievements} title={game.title}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <WrapCover game={game} className="h-[clamp(11rem,24vw,24rem)] uhd:h-[30rem] short:h-40" />
        <div className="flex flex-col gap-3 min-w-0 flex-1 basis-72">
          <p className={WRAP_LINE}>
            <span className="font-display italic font-extrabold text-text-main text-[1.6em] pr-1 tabular-nums">{hours ? hoursText(game) : game.unlocks.toLocaleString(lang)}</span>{' '}
            {hours ? T.wrap.games.hoursThisYear : span ? fill(T.wrap.games.achievementsIn, { days: plural(span.days, T.plurals.days, lang), span: spanText(span.from, span.to, T.wrap, lang) }) : plural(game.unlocks, T.plurals.achievementsWord, lang)}
          </p>
          <p className="text-sm text-text-secondary flex flex-wrap items-center">
            <Facts items={[game.console, hours && since && fill(T.wrap.games.hoursSince, { date: formatDay(since, lang) })]} />
          </p>
          {next.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-[0.8125rem] font-bold text-text-secondary">{T.wrap.games.next}</p>
              <ol className="enter-rows flex flex-wrap items-end gap-x-4 gap-y-3">
                {next.slice(0, 4).map((g) => (
                  <li key={`${g.source}:${g.id}`} className="w-24 flex flex-col gap-1.5 min-w-0">
                    <WrapCover game={g} className="h-[clamp(5rem,8vw,8rem)]" />
                    <span className="line-clamp-2 text-xs font-bold leading-tight">{g.title}</span>
                    <span className="text-xs text-text-secondary tabular-nums">{hours ? hoursText(g) : plural(g.unlocks, T.plurals.achievements, lang)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </WrapBlock>
  )
}
