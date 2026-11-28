'use client'

import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { useSubject } from '@/context/SubjectContext'
import { useCoverSrc } from '@/hooks/useCoverSrc'
import { formatDate } from '@/utils/dates'
import { gameHref, PLATFORM_NAME } from '@/utils/gameRef'
import type { LatestPerfect, PerfectCounts } from '@/utils/perfectGames'
import GameCover from '@/components/game-cover/GameCover'
import Figure from '@/components/ui/Figure'
import Kicker from '@/components/ui/Kicker'
import Facts from '@/components/ui/Facts'
import DateText from '@/components/ui/DateText'
import { TOOLTIP_SURFACE } from '@/components/ui/tooltip'
import FinishedWord from '../finished-word/FinishedWord'
import CollectionHeroBackdrop from '../collection-hero-backdrop/CollectionHeroBackdrop'

/** The heroes' shell (the streak's and the following's): the card radius, its ring, and the accent's wash from the top left. */
export const HERO = 'relative rounded-card overflow-hidden ring-1 ring-inset ring-ink/[0.06] bg-bg-card enter-card'
export const HERO_WASH = { backgroundImage: 'radial-gradient(ellipse at top left, rgb(var(--accent) / 0.25), transparent 60%)' }

/**
 * The top of the collection page, on the latest game's cover blurred: the title and the latest games at 100 % on
 * the left, the figures on the right with a link to the latest one. With nothing at 100 % yet it keeps its room and
 * its accent wash.
 */
export default function CollectionHero({ latest, counts, total, thisYear, year }: { latest: LatestPerfect[]; counts: PerfectCounts; total: number; thisYear: number; year: number }) {
  const { T, lang } = useLanguage()
  const subject = useSubject()
  const top = latest[0]
  const cover = useCoverSrc(top)
  const figure = (n: number) => (n > 0 ? 'main' : 'muted')

  return (
    <section aria-labelledby="collection-title" className={`@container ${HERO}`} style={HERO_WASH}>
      <CollectionHeroBackdrop src={cover} />
      {/* A container's own layout cannot answer its own width: the grid is inside it. */}
      <div className="relative grid grid-cols-1 @min-[52rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @min-[52rem]:min-h-[clamp(12rem,15vw,17rem)]">
        <div className="min-w-0 p-5 sm:p-7 flex flex-col gap-4 enter-rows">
          <div className="flex flex-col gap-1">
            <Kicker tone="accent" size="sm">{T.collectionPage.kicker}</Kicker>
            <h1 id="collection-title" className="font-display italic font-extrabold text-[clamp(2.25rem,3.4vw,3.5rem)] leading-[0.95] pr-1 text-text-main">{T.collectionPage.title}</h1>
          </div>
          <div className="flex flex-col gap-2 mt-auto">
            <Kicker size="xs">{T.collectionPage.latest}</Kicker>
            {latest.length === 0 ? (
              <p className="text-[0.8125rem] text-text-secondary min-h-16 flex items-center">{T.cards.noCompletedGamesSub}</p>
            ) : (
              <ul className="flex items-end gap-2.5 min-h-12">
                {latest.map((game) => (
                  <li key={game.key}>
                    <Link href={gameHref(game.source, game.id, subject)} aria-label={`${game.title}, ${formatDate(game.date, lang)}`} className="block rounded-box focus-ring">
                      <GameCover source={game.source} id={game.id} iconUrl={game.iconUrl} className="h-12" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="min-w-0 p-5 sm:p-7 pt-0 @min-[52rem]:pt-7 flex flex-col gap-4 justify-center @min-[52rem]:items-end">
          <dl className="flex flex-wrap gap-x-7 gap-y-3 @min-[52rem]:justify-end">
            <Figure term look="display" compact label={T.collectionPage.heroFigures.total} value={total} tone={figure(total)} />
            <Figure term look="display" compact label={T.collectionPage.heroFigures.hardcore} value={counts.hc} tone={counts.hc > 0 ? 'hardcore' : 'muted'} />
            <Figure term look="display" compact label={T.collectionPage.heroFigures.psn} value={counts.psn} tone={counts.psn > 0 ? 'psn' : 'muted'} />
            {counts.xbox > 0 && <Figure term look="display" compact label={PLATFORM_NAME.xbox} value={counts.xbox} tone="xbox" />}
            <Figure term look="display" compact label={T.collectionPage.inYear.replace('{year}', String(year))} value={thisYear} tone={thisYear > 0 ? 'accent' : 'muted'} />
          </dl>
          {top && (
            <Link
              href={gameHref(top.source, top.id, subject)}
              className={`max-w-full flex flex-wrap items-center gap-x-2 px-3.5 py-2 text-[0.8125rem] focus-ring ${TOOLTIP_SURFACE}`}
            >
              <span className="text-text-secondary">{T.collectionPage.latestBadge}</span>
              <Facts items={[<span key="t" className="font-bold truncate">{top.title}</span>, <DateText key="d" value={top.date} />, <FinishedWord key="f" game={top} />]} />
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
