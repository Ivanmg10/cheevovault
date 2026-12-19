'use client'

import { useMemo } from 'react'
import type { GameSource } from '@/types/game'
import type { UserAwards } from '@/types/types'
import type { SteamGameProgress } from '@/types/steam'
import type { PsnGameProgress } from '@/types/psn'
import type { XboxGameProgress } from '@/types/xbox'
import { useLanguage } from '@/context/LanguageContext'
import { useRaPlaytime } from '@/hooks/useRaPlaytime'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { fill } from '@/utils/wrapText'
import { formatPlaytime, hasUnloadedProgress, summarizeSteamLibrary } from '@/utils/steamFeed'
import { classifyPsnGame, totalPlaytime } from '@/utils/psnTitles'
import { classifyXboxGame, totalXboxPlaytime, xboxHasAchievements } from '@/utils/xboxTitles'
import Button from '@/components/ui/Button'
import { MARK } from '@/components/ui/shape'
import { Skeleton } from '@/components/ui/Skeleton'
import SectionHead from '@/components/ui/SectionHead'
import RaLogo from '@/components/ra-logo/RaLogo'
import SteamLogo from '@/components/steam-logo/SteamLogo'
import PlaystationLogo from '@/components/playstation-logo/PlaystationLogo'
import XboxLogo from '@/components/xbox-logo/XboxLogo'
import CompletionDistribution from '@/components/completion-distribution/CompletionDistribution'
import MasteryMix from '@/components/main-page/main-page-charts/mastery-mix/MasteryMix'
import CollectionNumbersTile from '../collection-numbers-tile/CollectionNumbersTile'

/**
 * The numbers behind the collection as one strip across the page: the total
 * play time on top, then a tile per platform side by side (RA's masteries and
 * award mix, the perfect games and how far along the rest are elsewhere), each
 * bar with its counts. Stacked in a column, they made the section far taller
 * than the collection beside them.
 */
/** The platform tiles' columns from 2xl, by how many there are. */
const WIDE_COLS: Record<number, string> = { 1: '2xl:grid-cols-1', 2: '2xl:grid-cols-2', 3: '2xl:grid-cols-3', 4: '2xl:grid-cols-4' }

export default function CollectionNumbers({
  awards,
  steamGames = [],
  psnGames = [],
  xboxGames = [],
  large = false,
  scope = 'page',
  selected,
  onSelect,
}: {
  awards: UserAwards | null
  steamGames?: SteamGameProgress[]
  psnGames?: PsnGameProgress[]
  xboxGames?: XboxGameProgress[]
  /** The title at a page card's size (the collection page's), not the home strip's. */
  large?: boolean
  scope?: 'page' | 'section'
  selected?: GameSource | null
  onSelect?: (source: GameSource) => void
}) {
  const { T, lang } = useLanguage()

  const steam = useMemo(() => summarizeSteamLibrary(steamGames), [steamGames])
  // RA's are the ones already kept per day (#227): the games it has read so far, the rest as they are read.
  const ra = useRaPlaytime()
  const playtimeMinutes = useMemo(
    () => steam.totalMinutes + totalPlaytime(psnGames) + totalXboxPlaytime(xboxGames) + (ra.minutes ?? 0),
    [steam.totalMinutes, psnGames, xboxGames, ra.minutes],
  )
  const fractions = useMemo(
    () => steamGames.filter((g) => g.achievementsLoaded && g.maxPossible > 0).map((g) => g.numAwarded / g.maxPossible),
    [steamGames],
  )
  const psnPerfect = useMemo(() => psnGames.filter((g) => classifyPsnGame(g) === 'completed').length, [psnGames])
  const psnFractions = useMemo(() => psnGames.map((g) => g.pctWon / 100), [psnGames])
  // A game with no achievements is just owned: it has no place in a completion count.
  const xboxPlayable = useMemo(() => xboxGames.filter(xboxHasAchievements), [xboxGames])
  const xboxPerfect = useMemo(() => xboxPlayable.filter((g) => classifyXboxGame(g) === 'completed').length, [xboxPlayable])
  const xboxFractions = useMemo(() => xboxPlayable.map((g) => g.pctWon / 100), [xboxPlayable])
  const perfectOf = (n: number) => `${T.steam.statPerfect} · ${n} ${T.steam.statGames.toLowerCase()}`

  // On a wide screen the platforms share the row evenly: three linked platforms are three columns, never a fourth left empty.
  const tiles = [Boolean(awards), steamGames.length > 0, psnGames.length > 0, xboxPlayable.length > 0].filter(Boolean).length
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        {large ? <SectionHead as="h3" size="lg" title={T.cards.yourNumbers} /> : <h3 className="text-sm font-semibold text-text-main">{T.cards.yourNumbers}</h3>}
        {ra.isLoading ? (
          <div role="status" aria-busy="true" aria-label={T.steam.totalPlaytime}>
            <Skeleton className="h-7 w-44" />
          </div>
        ) : playtimeMinutes > 0 && (
          <section aria-label={T.steam.totalPlaytime}>
            <p className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-text-main tabular-nums leading-none whitespace-nowrap">
                {formatPlaytime(playtimeMinutes, T.steam, lang)}
              </span>
              <span className="text-xs text-text-secondary">
                {T.steam.totalPlaytime} · {T.cards.playtimeSources}
              </span>
            </p>
          </section>
        )}
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${WIDE_COLS[tiles] ?? '2xl:grid-cols-4'}`}>
        {awards && (
          <CollectionNumbersTile
            pressed={selected === 'ra'}
            onToggle={onSelect && (() => onSelect('ra'))}
            label={PLATFORM_NAME.ra}
            logo={<RaLogo height={11} />}
            value={awards.MasteryAwardsCount ?? 0}
            valueClass="text-warning"
            caption={`${T.cards.mastered}${awards.TotalAwardsCount !== null ? ` · ${awards.TotalAwardsCount.toLocaleString(lang)} ${T.userStats.awards.toLowerCase()}` : ''}`}
          >
            <MasteryMix awards={awards} />
          </CollectionNumbersTile>
        )}
        {steamGames.length > 0 && (
          <CollectionNumbersTile
            pressed={selected === 'steam'}
            onToggle={onSelect && (() => onSelect('steam'))}
            label={PLATFORM_NAME.steam}
            logo={<SteamLogo size={12} className="text-steam" aria-hidden="true" />}
            value={steam.perfect}
            valueClass="text-steam"
            caption={perfectOf(fractions.length)}
          >
            <CompletionDistribution fractions={fractions} tone="steam" showTitle={false} note={hasUnloadedProgress(steamGames) ? T.steam.partialProgressNote : undefined} />
          </CollectionNumbersTile>
        )}
        {psnGames.length > 0 && (
          <CollectionNumbersTile
            pressed={selected === 'psn'}
            onToggle={onSelect && (() => onSelect('psn'))}
            label={PLATFORM_NAME.psn}
            logo={<PlaystationLogo size={12} className="text-psn" aria-hidden="true" />}
            value={psnPerfect}
            valueClass="text-psn"
            caption={perfectOf(psnGames.length)}
          >
            <CompletionDistribution fractions={psnFractions} tone="psn" showTitle={false} />
          </CollectionNumbersTile>
        )}
        {xboxPlayable.length > 0 && (
          <CollectionNumbersTile
            pressed={selected === 'xbox'}
            onToggle={onSelect && (() => onSelect('xbox'))}
            label={PLATFORM_NAME.xbox}
            logo={<XboxLogo size={12} className="text-success" aria-hidden="true" />}
            value={xboxPerfect}
            valueClass="text-success"
            caption={perfectOf(xboxPlayable.length)}
          >
            <CompletionDistribution fractions={xboxFractions} tone="xbox" showTitle={false} />
          </CollectionNumbersTile>
        )}
      </div>
      {onSelect && (
        <div role="status" className="min-h-7 flex items-center gap-1.5 text-[0.8125rem] text-text-secondary">
          {selected && (
            <>
              <span aria-hidden="true" className={`${MARK} font-extrabold text-accent`} />
              {fill(scope === 'section' ? T.collectionPage.filterOnlySection : T.collectionPage.filterOnly, { platform: PLATFORM_NAME[selected] })}
              <Button variant="quiet" size="sm" onClick={() => onSelect(selected)}>{T.collectionPage.filterClear}</Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
