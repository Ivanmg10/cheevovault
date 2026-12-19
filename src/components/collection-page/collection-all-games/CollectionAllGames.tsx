'use client'

import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { IconArrowsSort } from '@tabler/icons-react'
import type { GameSource } from '@/types/game'
import { useLanguage } from '@/context/LanguageContext'
import { useWhenChanged } from '@/hooks/useWhenChanged'
import { useCollectionView, type CollectionView } from '@/hooks/useCollectionView'
import { formatMonth } from '@/utils/dates'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { plural } from '@/utils/utils'
import { filterPerfects, groupPerfectsByMonth, groupPerfectsByYear, type PerfectFilter, type PerfectGame } from '@/utils/perfectGames'
import LazyWhenOpened from '@/components/lazy-when-opened/LazyWhenOpened'
import BrowseSearchChips from '@/components/main-page/main-page-browse/browse-search-chips/BrowseSearchChips'
import CollectionTile, { COLLECTION_GRID } from '@/components/main-page/main-page-collection/collection-tile/CollectionTile'
import Button from '@/components/ui/Button'
import Facts from '@/components/ui/Facts'
import SectionHead from '@/components/ui/SectionHead'
import SegmentedControl from '@/components/ui/SegmentedControl'

// Downloaded the first time it opens, not with the page.
const PerfectGamesOrderModal = dynamic(() => import('@/components/main-page/perfect-games-order-modal/PerfectGamesOrderModal'), { loading: () => null })

type Group = { key: string; label: string; games: PerfectGame[] }

/**
 * Every game at 100 %, as covers with their names, in one of three ways (a `SegmentedControl`, remembered): in the
 * player's own order (the home's, editable here too), or top to bottom by year or by month, newest first, a heading
 * for each. Chips narrow it to RA hardcore, softcore, Steam, PlayStation or Xbox. The tiles are the home's.
 */
export default function CollectionAllGames({
  games,
  allGames,
  platform,
  dates,
  order,
  onSaveOrder,
}: {
  /** In the player's saved order. */
  games: PerfectGame[]
  /** Unordered, as the reorder modal expects. */
  allGames: PerfectGame[]
  platform?: GameSource | null
  dates: Map<string, string>
  order: string[]
  onSaveOrder?: (order: string[]) => Promise<void>
}) {
  const [filter, setFilter] = useState<PerfectFilter>('all')
  const [editOpen, setEditOpen] = useState(false)
  const { T, lang } = useLanguage()
  const [view, setView] = useCollectionView()
  useWhenChanged([platform], () => setFilter('all'))

  const shown = useMemo(() => filterPerfects(games, filter), [games, filter])
  const groups = useMemo<Group[]>(() => {
    if (view === 'year') return groupPerfectsByYear(shown, dates).map((g) => ({ key: String(g.year), label: g.year === null ? T.cards.undated : String(g.year), games: g.games }))
    if (view === 'month') return groupPerfectsByMonth(shown, dates).map((g) => ({ key: String(g.month), label: g.month === null ? T.cards.undated : formatMonth(g.month, lang), games: g.games }))
    return []
  }, [view, shown, dates, lang, T.cards.undated])
  const labels: Record<PerfectFilter, string> = {
    all: T.cards.filterAll, raHc: T.cards.filterRaHc, raSc: T.cards.filterRaSc,
    steam: PLATFORM_NAME.steam, psn: PLATFORM_NAME.psn, xbox: PLATFORM_NAME.xbox,
  }
  const filters: PerfectFilter[] = platform === 'ra' ? ['all', 'raHc', 'raSc']
    : platform ? ['all', platform] : ['all', 'raHc', 'raSc', 'steam', 'psn']
  if (!platform && games.some((g) => g.source === 'xbox')) filters.push('xbox')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <SectionHead
          size="lg"
          title={T.collectionPage.all.title}
          hint={<span className="tabular-nums">{games.length.toLocaleString(lang)}</span>}
        />
        <div className="flex items-center gap-2 flex-wrap">
          <SegmentedControl<CollectionView>
            aria-label={T.cards.collectionView}
            value={view}
            onChange={setView}
            options={[
              { value: 'order', label: T.cards.viewMyOrder },
              { value: 'year', label: T.cards.viewByYear },
              { value: 'month', label: T.collectionPage.all.viewMonth },
            ]}
          />
          {view === 'order' && onSaveOrder && (
            <Button variant="quiet" size="sm" aria-label={T.cards.reorderMasteredAria} onClick={() => setEditOpen(true)}>
              <IconArrowsSort className="w-4 h-4" aria-hidden="true" />
              {T.statusSort.label}
            </Button>
          )}
        </div>
      </div>

      <BrowseSearchChips<PerfectFilter>
        label={T.cards.sectionCollection}
        value={filter}
        onChange={setFilter}
        options={filters.map((value) => ({ value, label: `${labels[value]} ${filterPerfects(games, value).length.toLocaleString(lang)}` }))}
      />

      <div className="min-h-44">
        {shown.length === 0 ? (
          <p className="text-[0.8125rem] text-text-secondary py-10 text-center">{games.length === 0 ? T.cards.noCompletedGamesSub : T.cards.noMatches}</p>
        ) : view === 'order' ? (
          <ul className={`${COLLECTION_GRID} enter-cards`}>
            {shown.map((g) => (
              <li key={g.key}>
                <CollectionTile game={g} date={dates.get(g.key)} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col gap-5">
            {groups.map((group) => (
              <section key={group.key} aria-label={`${group.label}, ${plural(group.games.length, T.plurals.games, lang)}`} className="flex flex-col gap-2">
                <h3 className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
                  <Facts items={[<span key="l" className="font-display italic font-extrabold text-xl leading-none text-text-main">{group.label}</span>, <span key="n" className="tabular-nums">{plural(group.games.length, T.plurals.games, lang)}</span>]} />
                  <span aria-hidden="true" className="h-px flex-1 bg-ink/[0.06]" />
                </h3>
                <ul className={`${COLLECTION_GRID} enter-cards`}>
                  {group.games.map((g) => (
                    <li key={g.key}>
                      <CollectionTile game={g} date={dates.get(g.key)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      {onSaveOrder && (
        <LazyWhenOpened open={editOpen}>
          <PerfectGamesOrderModal isOpen={editOpen} onClose={() => setEditOpen(false)} games={allGames} order={order} onSaveOrder={onSaveOrder} />
        </LazyWhenOpened>
      )}
    </div>
  )
}
