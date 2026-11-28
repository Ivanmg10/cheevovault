import { useMemo } from 'react'
import { useCollectionHours } from '@/hooks/useCollectionHours'
import { useCollectionFacts } from '@/hooks/useCollectionFacts'
import { gameKey } from '@/utils/gameRef'
import type { useCollectionData } from '@/hooks/useCollectionData'
import { agesOf, consolesOf, hardestOf, hoursOf, hourSlots, monthTotals, yearsBySource } from '@/utils/collectionCharts'

/** The seven charts' data, each with whether it is still being read and how to ask again when it failed. */
export type CollectionChartsData = ReturnType<typeof useCollectionCharts>

/**
 * What the collection page's charts draw, from the games at 100 % (`useCollectionData`) and what the app already
 * keeps: the hours each finished game had when it got to 100 % (`useCollectionHours`), how hard each was and the
 * release years the database keeps (`useCollectionFacts`). Nothing here asks a platform. The two reads the charts
 * wait on report on their own (`hoursRead`, `factsRead`), so the page does not wait for them.
 */
export function useCollectionCharts(data: ReturnType<typeof useCollectionData>, thisYear: number) {
  const kept = useCollectionHours()
  const { facts, isLoading, error, refetch } = useCollectionFacts()
  const { games, dated, dates, psnGames } = data

  const playedAs = useMemo(() => new Map(psnGames.map((g) => [gameKey('psn', g.id), g.playedAs])), [psnGames])
  const hours = useMemo(() => hoursOf(games, dated, kept.rows, playedAs), [games, dated, kept.rows, playedAs])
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
    hoursRead: { isLoading: kept.isLoading, error: kept.error, refetch: kept.refetch },
    factsRead: { isLoading, error, refetch },
  }
}
