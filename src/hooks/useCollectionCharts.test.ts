import { renderHook } from '@testing-library/react'
import { useCollectionCharts } from './useCollectionCharts'
import { useCollectionHours } from '@/hooks/useCollectionHours'
import { useCollectionFacts } from '@/hooks/useCollectionFacts'
import { datedGames } from '@/utils/collectionStats'
import type { PerfectGame } from '@/utils/perfectGames'

jest.mock('@/hooks/useCollectionHours', () => ({ useCollectionHours: jest.fn() }))
jest.mock('@/hooks/useCollectionFacts', () => ({ useCollectionFacts: jest.fn() }))

const game = (source: PerfectGame['source'], id: number, title: string): PerfectGame => ({ key: `${source}:${id}`, source, id, title, subtitle: source === 'ra' ? 'SNES' : 'PS4', hardcore: true })
const GAMES = [game('ra', 1, 'Zelda'), game('psn', 2, 'Jak 3')]
const DATES = new Map([['ra:1', '2026-03-09 23:10:00'], ['psn:2', '2026-04-02T10:00:00Z']])
const data = () =>
  ({ games: GAMES, dated: datedGames(GAMES, DATES, 'UTC'), dates: DATES, psnGames: [{ id: 2, playedAs: ['CUSA2'] }] }) as unknown as Parameters<typeof useCollectionCharts>[0]

// Zelda (finished 2026-03-09) and Jak 3 (2026-04-02) both had rows before their day; Jak 3 is a set of one played title.
function reads(over: { hours?: object; facts?: object } = {}) {
  ;(useCollectionHours as jest.Mock).mockReturnValue({ rows: { 'ra:1': [['2026-03-01', 60], ['2026-03-08', 120], ['2026-03-20', 300]], 'psn:CUSA2': [['2026-03-30', 900]] }, isLoading: false, error: false, refetch: jest.fn(), ...over.hours })
  ;(useCollectionFacts as jest.Mock).mockReturnValue({ facts: { hardest: { 'psn:2': { rarity: 4.2, platinum: true, hardness: 1.2 } }, years: { 'ra:1': 1998 } }, isLoading: false, error: false, refetch: jest.fn(), ...over.facts })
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
  reads({ hours: { isLoading: true, rows: null }, facts: { facts: null, isLoading: true, error: true, refetch } })
  const { result } = renderHook(() => useCollectionCharts(data(), 2026))
  expect(result.current.hoursRead.isLoading).toBe(true)
  expect(result.current.factsRead).toMatchObject({ isLoading: true, error: true, refetch })
  expect(result.current.hours.list).toEqual([])
  expect(result.current.hardest.list).toEqual([])
  expect(result.current.ages.of).toBe(0)
})

test('a game finished before its hours were kept is unknown, whatever the platform total is today', () => {
  reads({ hours: { rows: { 'ra:1': [['2026-03-10', 600]], 'psn:CUSA2': [['2026-03-30', 900]] } } })
  const { result } = renderHook(() => useCollectionCharts(data(), 2026))
  expect(result.current.hours.list.map((h) => h.game.key)).toEqual(['psn:2'])
  expect(result.current.hours).toMatchObject({ of: 1, count: 2 })
})
