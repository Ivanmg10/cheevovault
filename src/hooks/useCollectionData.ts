import { useMemo } from 'react'
import type { GameSource } from '@/types/game'
import { useGamesData } from '@/context/GamesDataContext'
import { useSteamGamesData } from '@/context/SteamGamesDataContext'
import { usePsnGamesData } from '@/context/PsnGamesDataContext'
import { useXboxGamesData } from '@/context/XboxGamesDataContext'
import { useUserAwards } from '@/hooks/useUserAwards'
import { usePerfectGamesOrder } from '@/hooks/usePerfectGamesOrder'
import { applyPerfectOrder, buildPerfectGames, countPerfectGames, latestPerfects, perfectDates } from '@/utils/perfectGames'
import { datedGames } from '@/utils/collectionStats'

/** Covers on the hero's strip of the latest games. */
export const LATEST_SHOWN = 5

/**
 * Everything the collection page draws, from the libraries the home already shares (so nothing is asked twice) and
 * through the home's own rule for what is finished (`perfectGames.ts`): the games at 100 % in the player's order, the
 * day each got there, the latest ones and the counts. `isLoading` covers every linked platform, so the page lands whole.
 * Hidden games and consoles are already out of the libraries and the awards.
 */
export function useCollectionData(platform: GameSource | null = null) {
  const ra = useGamesData()
  const steam = useSteamGamesData()
  const psn = usePsnGamesData()
  const xbox = useXboxGamesData()
  const { awards, isLoading: awardsLoading, error: awardsError, refetch: refetchAwards } = useUserAwards()
  const { order, saveOrder, error: orderError, retry: retryOrder } = usePerfectGamesOrder()

  const all = useMemo(() => buildPerfectGames(ra.all, steam.library, psn.library, xbox.library), [ra.all, steam.library, psn.library, xbox.library])
  const games = useMemo(() => platform ? all.filter((g) => g.source === platform) : all, [all, platform])
  const ordered = useMemo(() => applyPerfectOrder(games, order), [games, order])
  const counts = useMemo(() => countPerfectGames(games), [games])
  const dates = useMemo(() => perfectDates(awards?.VisibleUserAwards, steam.library, psn.library, xbox.library), [awards, steam.library, psn.library, xbox.library])
  const dated = useMemo(() => datedGames(games, dates), [games, dates])
  const recent = useMemo(
    () => latestPerfects(awards?.VisibleUserAwards, steam.library, Infinity, psn.library, xbox.library),
    [awards, steam.library, psn.library, xbox.library],
  )
  const latest = useMemo(
    () => (platform ? recent.filter((g) => g.source === platform) : recent).slice(0, LATEST_SHOWN),
    [recent, platform],
  )

  // One platform that cannot be read leaves only itself out: the page shows the rest and says which one failed. Only
  // when nothing could be read is the whole collection an error.
  const failedSources: GameSource[] = [
    ...(ra.error || awardsError ? ['ra' as const] : []),
    ...(steam.libraryError ? ['steam' as const] : []),
    ...(psn.libraryError ? ['psn' as const] : []),
    ...(xbox.libraryError ? ['xbox' as const] : []),
  ]
  const retry = () => {
    if (ra.error) ra.refetch()
    if (awardsError) refetchAwards()
    if (steam.libraryError) steam.refetch()
    if (psn.libraryError) psn.refetch()
    if (xbox.libraryError) xbox.refetch()
  }

  return {
    allGames: all,
    games,
    ordered,
    counts,
    dates,
    dated,
    latest,
    order,
    saveOrder,
    orderError,
    retryOrder,
    awards,
    steamGames: steam.library,
    psnGames: psn.library,
    xboxGames: xbox.library,
    isLoading: ra.isLoading || awardsLoading || steam.libraryLoading || psn.libraryLoading || xbox.libraryLoading,
    error: failedSources.length > 0 && all.length === 0,
    failedSources,
    retry,
  }
}
