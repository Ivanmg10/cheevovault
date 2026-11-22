import { renderHook } from '@testing-library/react'
import { useCollectionCharts } from './useCollectionCharts'
import { useRaPlaytime } from '@/hooks/useRaPlaytime'
import { useCollectionFacts } from '@/hooks/useCollectionFacts'
import { datedGames } from '@/utils/collectionStats'
import type { PerfectGame } from '@/utils/perfectGames'

jest.mock('@/hooks/useRaPlaytime', () => ({ useRaPlaytime: jest.fn() }))
jest.mock('@/hooks/useCollectionFacts', () => ({ useCollectionFacts: jest.fn() }))

const game = (source: PerfectGame['source'], id: number, title: string): PerfectGame => ({ key: `${source}:${id}`, source, id, title, subtitle: source === 'ra' ? 'SNES' : 'PS4', hardcore: true })
const GAMES = [game('ra', 1, 'Zelda'), game('psn', 2, 'Jak 3')]
const DATES = new Map([['ra:1', '2026-03-09 23:10:00'], ['psn:2', '2026-04-02T10:00:00Z']])
const data = () =>
  ({ games: GAMES, dated: datedGames(GAMES, DATES, 'UTC'), dates: DATES, steamGames: [], psnGames: [{ id: 2, playtimeMinutes: 900 }], xboxGames: [] }) as unknown as Parameters<typeof useCollectionCharts>[0]

function reads(over: { ra?: object; facts?: object } = {}) {
  ;(useRaPlaytime as jest.Mock).mockReturnValue({ games: { '1': 120 }, minutes: 120, isLoading: false, error: false, refetch: jest.fn(), ...over.ra })
  ;(useCollectionFacts as jest.Mock).mockReturnValue({ facts: { hardest: { 'psn:2': { rarity: 4.2, platinum: true } }, years: { 'ra:1': 1998 } }, isLoading: false, error: false, refetch: jest.fn(), ...over.facts })
}

test('each chart draws from the finished games and what the app keeps, never from a platform', () => {
  reads()
  const { result } = renderHook(() => useCollectionCharts(data(), 2026))
  const c = result.current
  expect(c.hours.list.map((h) => [h.game.key, h.minutes])).toEqual([['psn:2', 900], ['ra:1', 120]])
  expect(c.hardest.list.map((h) => h.game.key)).toEqual(['psn:2'])
  expect(c.consoles.consoles).toBe(2)
  expect(c.split.map((y) => y.year)).toEqual([2026])
  expect(c.months.counts[2]).toBe(1)
  expect(c.ages.counts[0]).toBe(0)
  expect(c.ages.median).toBe(28)
  expect(c.count).toBe(2)
})

test('the two reads the charts wait on report on their own, so the page does not wait for them', () => {
  const refetch = jest.fn()
  reads({ ra: { isLoading: true, games: null }, facts: { facts: null, isLoading: true, error: true, refetch } })
  const { result } = renderHook(() => useCollectionCharts(data(), 2026))
  expect(result.current.hoursRead.isLoading).toBe(true)
  expect(result.current.factsRead).toMatchObject({ isLoading: true, error: true, refetch })
  expect(result.current.hours.list.map((h) => h.game.key)).toEqual(['psn:2'])
  expect(result.current.hardest.list).toEqual([])
  expect(result.current.ages.of).toBe(0)
})
