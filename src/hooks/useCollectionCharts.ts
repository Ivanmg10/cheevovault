import { useMemo } from 'react'
import { useRaPlaytime } from '@/hooks/useRaPlaytime'
import { useCollectionFacts } from '@/hooks/useCollectionFacts'
import type { useCollectionData } from '@/hooks/useCollectionData'
import { agesOf, consolesOf, hardestOf, hoursOf, hourSlots, monthTotals, playtimeByKey, yearsBySource } from '@/utils/collectionCharts'

/** The seven charts' data, each with whether it is still being read and how to ask again when it failed. */
export type CollectionChartsData = ReturnType<typeof useCollectionCharts>

/**
 * What the collection page's charts draw, from the games at 100 % (`useCollectionData`) and what the app already
 * keeps: the hours of each platform (RetroAchievements' come from their own read, `useRaPlaytime`), the trophy rarity
 * and release years the database keeps (`useCollectionFacts`). Nothing here asks a platform. The two reads the charts
 * wait on report on their own (`hoursRead`, `factsRead`), so the page does not wait for them.
 */
export function useCollectionCharts(data: ReturnType<typeof useCollectionData>, thisYear: number) {
  const ra = useRaPlaytime()
  const { facts, isLoading, error, refetch } = useCollectionFacts()
  const { games, dated, dates, steamGames, psnGames, xboxGames } = data

  const hours = useMemo(() => hoursOf(games, playtimeByKey(steamGames, psnGames, xboxGames, ra.games), dated), [games, dated, steamGames, psnGames, xboxGames, ra.games])
  const hardest = useMemo(() => hardestOf(games, facts?.hardest ?? null), [games, facts])
  const slots = useMemo(() => hourSlots(games, dates), [games, dates])
  const consoles = useMemo(() => consolesOf(games), [games])
  const split = useMemo(() => yearsBySource(dated, thisYear), [dated, thisYear])
  const months = useMemo(() => monthTotals(dated), [dated])
  const ages = useMemo(() => agesOf(dated, facts?.years ?? null), [dated, facts])

  return {
    hours,
    hardest,
    slots,
    consoles,
    split,
    months,
    ages,
    count: games.length,
    hoursRead: { isLoading: ra.isLoading, error: ra.error, refetch: ra.refetch },
    factsRead: { isLoading, error, refetch },
  }
}
