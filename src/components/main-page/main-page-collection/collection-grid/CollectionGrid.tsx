'use client'

import { useMemo, useState } from 'react'
import { IconEdit } from '@tabler/icons-react'
import dynamic from 'next/dynamic'
import type { GameSource } from '@/types/game'
import { useLanguage } from '@/context/LanguageContext'
import { useWhenChanged } from '@/hooks/useWhenChanged'
import { filterPerfects, perfectFilterOptions, groupPerfectsByYear, PerfectFilter, PerfectGame } from '@/utils/perfectGames'
import LazyWhenOpened from '@/components/lazy-when-opened/LazyWhenOpened'
import BrowseSearchChips from '@/components/main-page/main-page-browse/browse-search-chips/BrowseSearchChips'
import CollectionTile, { COLLECTION_GRID } from '../collection-tile/CollectionTile'

// Downloaded the first time it opens, not with the page.
const PerfectGamesOrderModal = dynamic(() => import('@/components/main-page/perfect-games-order-modal/PerfectGamesOrderModal'), { loading: () => null })

type View = 'year' | 'order'

/**
 * Every game at 100%, as covers with their names. By default in the user's
 * own order, editable as before; "by year" groups them by the year each got
 * there, newest first, with the dates on show. Chips narrow it to RA
 * hardcore, RA softcore, Steam, PlayStation or Xbox.
 */
export default function CollectionGrid({
  games,
  allGames,
  platform,
  dates,
  order,
  onSaveOrder,
}: {
  /** In the user's saved order. */
  games: PerfectGame[]
  /** Unordered, as the reorder modal expects. */
  allGames: PerfectGame[]
  platform?: GameSource | null
  dates: Map<string, string>
  order: string[]
  /** Absent when the order is someone else's: it can be read, not changed. */
  onSaveOrder?: (order: string[]) => Promise<void>
}) {
  const [filter, setFilter] = useState<PerfectFilter>('all')
  const [view, setView] = useState<View>('order')
  const [editOpen, setEditOpen] = useState(false)
  const { T, lang } = useLanguage()
  useWhenChanged([platform], () => setFilter('all'))

  const shown = useMemo(() => filterPerfects(games, filter), [games, filter])
  const groups = useMemo(() => groupPerfectsByYear(shown, dates), [shown, dates])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-sm font-semibold text-text-main">
          {T.cards.sectionCollection} <span className="text-text-secondary font-normal tabular-nums">· {games.length.toLocaleString(lang)}</span>
        </h3>
        <div className="flex items-center gap-2">
          <BrowseSearchChips<View>
            label={T.cards.collectionView}
            value={view}
            onChange={setView}
            options={[
              { value: 'year', label: T.cards.viewByYear },
              { value: 'order', label: T.cards.viewMyOrder },
            ]}
          />
          {view === 'order' && onSaveOrder && (
            <button
              onClick={() => setEditOpen(true)}
              aria-label={T.cards.reorderMasteredAria}
              className="p-1.5 rounded-chip text-text-secondary hover:text-text-main hover:bg-ink/5 transition-colors focus-ring"
            >
              <IconEdit className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <BrowseSearchChips<PerfectFilter>
        label={T.cards.sectionCollection}
        value={filter}
        onChange={setFilter}
        options={perfectFilterOptions(games, platform, T, lang)}
      />

      {shown.length === 0 ? (
        <p className="text-xs text-text-secondary py-6 text-center">{T.cards.noMatches}</p>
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
            <section key={group.year ?? 'undated'} className="flex flex-col gap-2">
              <h4 className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
                <span className="text-text-main">{group.year ?? T.cards.undated}</span>
                <span className="tabular-nums">· {group.games.length.toLocaleString(lang)}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-ink/[0.06]" />
              </h4>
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

      {onSaveOrder && (
        <LazyWhenOpened open={editOpen}>
          <PerfectGamesOrderModal isOpen={editOpen} onClose={() => setEditOpen(false)} games={allGames} order={order} onSaveOrder={onSaveOrder} />
        </LazyWhenOpened>
      )}
    </div>
  )
}
