'use client'

import Link from 'next/link'
import { IconTrophy } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import { useSubject } from '@/context/SubjectContext'
import { useCoverTint } from '@/hooks/useCoverTint'
import { NEUTRAL_TINT } from '@/hooks/useImageTint'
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

// The picture melts into the text beside it (from the top when it is stacked under it), in every theme: a mask, so
// there is no colour to match.
const FADE_STACKED = '[mask-image:linear-gradient(to_bottom,transparent_0,rgb(0_0_0/0.45)_10%,rgb(0_0_0/0.85)_21%,#000_32%)]'
const FADE_BESIDE = '@min-[52rem]:[mask-image:linear-gradient(to_right,transparent_0,rgb(0_0_0/0.45)_14%,rgb(0_0_0/0.85)_28%,#000_46%)]'

/** The heroes' shell (the streak's and the following's): the card radius, its ring, and the accent's wash from the top left. */
export const HERO = 'relative rounded-card overflow-hidden ring-1 ring-inset ring-ink/[0.06] bg-bg-card enter-card'
export const HERO_WASH = { backgroundImage: 'radial-gradient(ellipse at top left, rgb(var(--accent) / 0.25), transparent 60%)' }

/** The latest game's colour behind the whole hero: strongest where the cover melts in, a breath of it at the text's corner. */
const coverWash = (rgb: string) => ({
  backgroundImage: `radial-gradient(ellipse at 85% 45%, rgb(${rgb} / 0.62), transparent 78%), radial-gradient(ellipse at top left, rgb(${rgb} / 0.3), transparent 62%)`,
})

/**
 * The top of the collection page: its title and figures and the latest games at 100 % on the left, and the
 * latest one's cover on the right at its own proportions (never cropped), fading into the text. With nothing at
 * 100 % yet it keeps its room, with a trophy where the cover would be.
 */
export default function CollectionHero({ latest, counts, total, thisYear, year }: { latest: LatestPerfect[]; counts: PerfectCounts; total: number; thisYear: number; year: number }) {
  const { T, lang } = useLanguage()
  const subject = useSubject()
  const top = latest[0]
  const tint = useCoverTint(top)
  const wash = tint === null ? undefined : coverWash(tint === NEUTRAL_TINT ? 'var(--accent)' : tint)
  const figure = (n: number) => (n > 0 ? 'main' : 'muted')

  return (
    <section aria-labelledby="collection-title" className={`@container ${HERO}`} style={top ? undefined : HERO_WASH}>
      {/* The cover's colour fades in once it is read; until then the card is plain, and a cover with no colour of its own gets the accent. */}
      {top && <div aria-hidden="true" data-testid="cover-wash" style={wash} className={`absolute inset-0 transition-opacity duration-(--motion-open) ${wash ? 'opacity-100' : 'opacity-0'}`} />}
      {/* A container's own layout cannot answer its own width: the grid is inside it. */}
      <div className="relative grid grid-cols-1 @min-[52rem]:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="min-w-0 p-5 sm:p-7 flex flex-col gap-3 enter-rows">
        <div className="flex flex-col gap-1">
          <Kicker tone="accent" size="sm">{T.collectionPage.kicker}</Kicker>
          <h1 id="collection-title" className="font-display italic font-extrabold text-[clamp(2.25rem,3.4vw,3.5rem)] leading-[0.95] pr-1 text-text-main">{T.collectionPage.title}</h1>
        </div>
        <dl className="flex flex-wrap gap-x-9 gap-y-3 py-1">
          <Figure term look="display" label={T.collectionPage.heroFigures.total} value={total} tone={figure(total)} />
          <Figure term look="display" label={T.collectionPage.heroFigures.hardcore} value={counts.hc} tone={counts.hc > 0 ? 'hardcore' : 'muted'} />
          <Figure term look="display" label={T.collectionPage.heroFigures.psn} value={counts.psn} tone={counts.psn > 0 ? 'psn' : 'muted'} />
          {counts.xbox > 0 && <Figure term look="display" label={PLATFORM_NAME.xbox} value={counts.xbox} tone="xbox" />}
          <Figure term look="display" label={T.collectionPage.inYear.replace('{year}', String(year))} value={thisYear} tone={thisYear > 0 ? 'accent' : 'muted'} />
        </dl>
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

      <div className="relative min-h-48 short:min-h-40 @min-[52rem]:min-h-[clamp(12rem,15vw,17rem)]">
        {top ? (
          <>
            <div className="absolute inset-0 flex justify-center @min-[52rem]:justify-end">
              <div className={`h-full max-w-full ${FADE_STACKED} ${FADE_BESIDE}`}>
                <GameCover source={top.source} id={top.id} iconUrl={top.iconUrl} className="h-full" />
              </div>
            </div>
            <Link
              href={gameHref(top.source, top.id, subject)}
              className={`absolute right-4 bottom-4 max-w-[calc(100%-2rem)] flex flex-wrap items-center gap-x-2 px-3.5 py-2 text-[0.8125rem] focus-ring ${TOOLTIP_SURFACE}`}
            >
              <span className="text-text-secondary">{T.collectionPage.latestBadge}</span>
              <Facts items={[<span key="t" className="font-bold truncate">{top.title}</span>, <DateText key="d" value={top.date} />, <FinishedWord key="f" game={top} />]} />
            </Link>
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <IconTrophy className="w-24 h-24 text-text-secondary/40" strokeWidth={1.5} aria-hidden="true" />
          </div>
        )}
      </div>
      </div>
    </section>
  )
}
