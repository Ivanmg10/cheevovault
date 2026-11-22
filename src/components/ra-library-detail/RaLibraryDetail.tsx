'use client'

import { useMemo } from 'react'
import type { RetroAchievementsGameWithAchievements } from '@/types/types'
import type { CategoryGame } from '@/hooks/useGamesByCategory'
import { useLanguage } from '@/context/LanguageContext'
import { AchievementGrid } from '@/components/achievement-grid/AchievementGrid'
import { SectionFallback } from '@/components/ui/SectionFallback'
import LibraryGameDetail from '@/components/library-game-detail/LibraryGameDetail'
import { asCategory } from '@/utils/utils'
import { fromRa } from '@/utils/gameInsights'
import { parseReleaseYear } from '@/utils/utils'
import { raAwardCompletedAt } from '@/utils/completionDates'
import { raImageUrl } from '@/utils/raAssets'
import { raAchievementList } from '@/utils/gameAchievements'
import { gameInfoRows } from '@/utils/gameInfoRows'
import { raPlaytimeMinutes } from '@/utils/raPlaytime'
import { formatPlaytime } from '@/utils/steamFeed'



/**
 * An opened RA card in a status list. The card asks for the game and hands
 * what came back; this turns it into the shared detail layout.
 */
export default function RaLibraryDetail({
  game,
  gameId,
  category,
  data,
  loading,
  error,
  onRetry,
}: {
  game: CategoryGame
  gameId: number | string
  category?: string
  data: RetroAchievementsGameWithAchievements | null
  loading: boolean
  error?: boolean
  onRetry: () => void
}) {
  const { T, lang } = useLanguage()

  const achievements = useMemo(
    () =>
      data
        ? raAchievementList(data)
            .sort((a, b) => a.DisplayOrder - b.DisplayOrder)
        : [],
    [data],
  )
  const items = useMemo(() => fromRa(achievements, data?.NumDistinctPlayers ?? 0, gameId), [achievements, data, gameId])

  // Before the answer, the ring goes by what the list already knows.
  const known = 'AchievementsPublished' in game
    ? { earned: 0, total: game.AchievementsPublished ?? 0 }
    : { earned: game.NumAwarded, total: game.MaxPossible }
  const total = items.length > 0 ? items.length : known.total
  const earned = items.length > 0 ? items.filter((a) => a.earned).length : known.earned

  // Who made it and when, as RA knows it; what it does not say is left out.
  const year = parseReleaseYear(data?.Released)
  const info = data
    ? gameInfoRows(T.libraryDetail, {
        console: data.ConsoleName,
        developers: data.Developer ? [data.Developer] : [],
        publishers: data.Publisher ? [data.Publisher] : [],
        genres: data.Genre ? [data.Genre] : [],
        released: year ? String(year) : null,
      })
    : []

  const playtime = raPlaytimeMinutes(data?.UserTotalPlaytime) || null

  return (
    <LibraryGameDetail
      category={asCategory(category)}
      items={items}
      completedAt={data ? raAwardCompletedAt(data) : null}
      state={loading ? 'loading' : error && !data ? 'error' : 'ready'}
      errorNode={<SectionFallback error onRefresh={onRetry}>{null}</SectionFallback>}
      ring={{ earned, total, label: T.gameExpanded.allAchievements }}
      game={{ source: 'ra', id: Number(gameId), title: game.Title, iconUrl: raImageUrl(game.ImageIcon) }}
      info={info}
      facts={
        data
          ? [
              { label: T.libraryDetail.players, value: (data.NumDistinctPlayers ?? 0).toLocaleString(lang) },
              ...(playtime ? [{ label: T.steam.playtime, value: formatPlaytime(playtime, T.steam, lang) }] : []),
            ]
          : []
      }
      empty={T.statusGameItem.noPublishedAchievements}
      grid={
        <AchievementGrid
          achievements={achievements}
          total={total}
          numDistinctPlayers={data?.NumDistinctPlayers ?? 1}
          gameId={gameId}
          gameTitle={game.Title}
          badgeSize={48}
        />
      }
    />
  )
}
