'use client'

import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { useSubject } from '@/context/SubjectContext'
import { gameHref, PLATFORM_NAME } from '@/utils/gameRef'
import type { LatestPerfect, PerfectCounts } from '@/utils/perfectGames'
import CoverWall from '@/components/cover-wall/CoverWall'
import Figure from '@/components/ui/Figure'
import Kicker from '@/components/ui/Kicker'
import Facts from '@/components/ui/Facts'
import DateText from '@/components/ui/DateText'
import { TOOLTIP_SURFACE } from '@/components/ui/tooltip'
import FinishedWord from '../finished-word/FinishedWord'

/** The heroes' shell (the streak's and the following's): the card radius, its ring, and the accent's wash from the top left. */
export const HERO = 'relative isolate rounded-card overflow-hidden ring-1 ring-inset ring-ink/[0.06] bg-bg-card enter-card'
export const HERO_WASH = { backgroundImage: 'radial-gradient(ellipse at top left, rgb(var(--accent) / 0.25), transparent 60%)' }

/**
 * The top of the collection page, on a wall of the player's own finished games' covers (`CoverWall`, the owner's pick of
 * 2026-11-28): the title and the figures (finished, hardcore, PlayStation, this year) with a link to the latest 100 %.
 * With nothing at 100 % yet it keeps its room and says so.
 */
export default function CollectionHero({ latest, arts, counts, total, thisYear, year }: { latest: LatestPerfect[]; arts: string[]; counts: PerfectCounts; total: number; thisYear: number; year: number }) {
  const { T } = useLanguage()
  const subject = useSubject()
  const top = latest[0]
  const figure = (n: number) => (n > 0 ? 'main' : 'muted')

  return (
    <section aria-labelledby="collection-title" className={`@container ${HERO}`} style={HERO_WASH}>
      <CoverWall arts={arts} />
      <div className="p-5 sm:p-8 flex flex-col justify-center gap-5 @min-[52rem]:max-w-[40rem] @min-[52rem]:min-h-[clamp(14rem,17vw,19rem)] enter-rows">
        <div className="flex flex-col gap-1">
          <Kicker tone="accent" size="sm">{T.collectionPage.kicker}</Kicker>
          <h1 id="collection-title" className="font-display italic font-extrabold text-[clamp(2.25rem,3.4vw,3.5rem)] leading-[0.95] pr-1 text-text-main">{T.collectionPage.title}</h1>
        </div>
        <dl className="flex flex-wrap gap-x-7 gap-y-3">
          <Figure term look="display" compact label={T.collectionPage.heroFigures.total} value={total} tone={figure(total)} />
          <Figure term look="display" compact label={T.collectionPage.heroFigures.hardcore} value={counts.hc} tone={counts.hc > 0 ? 'hardcore' : 'muted'} />
          <Figure term look="display" compact label={T.collectionPage.heroFigures.psn} value={counts.psn} tone={counts.psn > 0 ? 'psn' : 'muted'} />
          {counts.xbox > 0 && <Figure term look="display" compact label={PLATFORM_NAME.xbox} value={counts.xbox} tone="xbox" />}
          <Figure term look="display" compact label={T.collectionPage.inYear.replace('{year}', String(year))} value={thisYear} tone={thisYear > 0 ? 'accent' : 'muted'} />
        </dl>
        {top ? (
          <Link
            href={gameHref(top.source, top.id, subject)}
            className={`self-start max-w-full flex flex-wrap items-center gap-x-2 px-3.5 py-2 text-[0.8125rem] focus-ring ${TOOLTIP_SURFACE}`}
          >
            <span className="text-text-secondary">{T.collectionPage.latestBadge}</span>
            <Facts items={[<span key="t" className="font-bold truncate">{top.title}</span>, <DateText key="d" value={top.date} />, <FinishedWord key="f" game={top} />]} />
          </Link>
        ) : (
          <p className="text-[0.8125rem] text-text-secondary">{T.cards.noCompletedGamesSub}</p>
        )}
      </div>
    </section>
  )
}
