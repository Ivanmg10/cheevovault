import type { PerfectGame } from '@/utils/perfectGames'
import type { DatedGame } from '@/utils/collectionStats'
import { agesOf, consolesOf, hardestOf, hoursOf, hourSlots, monthTotals, playtimeByKey, yearsBySource } from './collectionCharts'

const game = (source: PerfectGame['source'], id: number, title = `${source} ${id}`, subtitle = source === 'steam' ? 'Steam' : 'PS4'): PerfectGame => ({ key: `${source}:${id}`, source, id, title, subtitle, hardcore: false })
const dated = (g: PerfectGame, day: string): DatedGame => ({ game: g, day })

describe('playtimeByKey', () => {
  test('takes each platform own minutes by key and leaves out the games with none', () => {
    const m = playtimeByKey([{ id: 1, playtimeForever: 90 }, { id: 2, playtimeForever: 0 }], [{ id: 3, playtimeMinutes: 600 }, { id: 4, playtimeMinutes: null }], [], { '7': 120, '8': 0 })
    expect([...m]).toEqual([['steam:1', 90], ['psn:3', 600], ['ra:7', 120]])
  })
  test('no RA hours read yet is no RA game', () => {
    expect(playtimeByKey([], [], [], null).size).toBe(0)
  })
})

describe('hoursOf', () => {
  const games = [game('steam', 1), game('psn', 2), game('ra', 3), game('steam', 4)]
  test('the most first, with the total, the middle and how many have hours', () => {
    const r = hoursOf(games, new Map([['steam:1', 60], ['psn:2', 180], ['ra:3', 120]]))
    expect(r.list.map((h) => h.game.key)).toEqual(['psn:2', 'ra:3', 'steam:1'])
    expect(r).toMatchObject({ total: 360, median: 120, of: 3, count: 4 })
  })
  test('each game carries the day it got to 100 %, null when it has none', () => {
    const r = hoursOf(games, new Map([['steam:1', 60], ['psn:2', 180]]), [dated(games[0], '2026-02-03')])
    expect(r.list.map((h) => [h.game.key, h.day])).toEqual([['psn:2', null], ['steam:1', '2026-02-03']])
  })
  test('the middle of an even count is the mean of the two', () => {
    expect(hoursOf(games, new Map([['steam:1', 60], ['psn:2', 180]])).median).toBe(120)
  })
  test('with none it is empty, not zero hours', () => {
    expect(hoursOf(games, new Map())).toMatchObject({ list: [], total: 0, median: 0, of: 0, count: 4 })
  })
})

describe('hardestOf', () => {
  const games = [game('psn', 1), game('psn', 2), game('psn', 3), game('steam', 4)]
  const facts = { 'psn:1': { rarity: 4.2, platinum: true }, 'psn:2': { rarity: 1.6, platinum: true }, 'steam:9': { rarity: 0.1, platinum: false } }
  test('the rarest first, counting every finished game', () => {
    const r = hardestOf(games, facts)
    expect(r.list.map((h) => h.game.key)).toEqual(['psn:2', 'psn:1'])
    expect(r).toMatchObject({ of: 2, count: 4 })
  })
  test('every platform takes part: a Steam and an RA game rank beside the PlayStation ones', () => {
    const all = [...games, game('ra', 5, 'Zelda')]
    const r = hardestOf(all, { ...facts, 'steam:4': { rarity: 0.7, platinum: false }, 'ra:5': { rarity: 2.5, platinum: false } })
    expect(r.list.map((h) => h.game.key)).toEqual(['steam:4', 'psn:2', 'ra:5', 'psn:1'])
    expect(r).toMatchObject({ of: 4, count: 5 })
  })
  test('a fact for a game that is not finished is ignored, and the list is capped', () => {
    expect(hardestOf(games, facts, 1).list).toHaveLength(1)
    expect(hardestOf(games, null)).toMatchObject({ list: [], of: 0 })
  })
})

describe('hourSlots', () => {
  test('counts by three-hour slot on the given clock, and the busiest', () => {
    const games = [game('ra', 1), game('psn', 2), game('psn', 3), game('steam', 4)]
    const dates = new Map([['ra:1', '2026-03-09 23:30:00'], ['psn:2', '2026-03-09T21:10:00Z'], ['psn:3', '2026-03-10T00:20:00Z'], ['steam:4', 'nonsense']])
    const r = hourSlots(games, dates, 'UTC')
    expect(r.counts).toEqual([1, 0, 0, 0, 0, 0, 0, 2])
    expect(r).toMatchObject({ total: 3, top: 7 })
    expect(r.games.map((g) => g.map((x) => x.key))).toEqual([['psn:3'], [], [], [], [], [], [], ['ra:1', 'psn:2']])
  })
  test('the same moment is another slot in another zone', () => {
    expect(hourSlots([game('ra', 1)], new Map([['ra:1', '2026-03-09 23:30:00']]), 'Europe/Madrid').counts[0]).toBe(1)
  })
})

describe('consolesOf', () => {
  test('counts per console of a platform, the most first', () => {
    const r = consolesOf([game('steam', 1), game('steam', 2), game('psn', 3), game('ra', 4, 'x', 'PlayStation 2'), game('psn', 5)])
    expect(r.rows.map((row) => ({ name: row.name, source: row.source, count: row.count }))).toEqual([{ name: 'PS4', source: 'psn', count: 2 }, { name: 'Steam', source: 'steam', count: 2 }, { name: 'PlayStation 2', source: 'ra', count: 1 }])
    expect(r.rows.map((row) => row.games.map((g) => g.key))).toEqual([['psn:3', 'psn:5'], ['steam:1', 'steam:2'], ['ra:4']])
    expect(r.consoles).toBe(3)
  })
  test('the ones past the limit are one row together, and all are counted', () => {
    const games = ['A', 'B', 'C', 'D'].map((c, i) => game('ra', i, c, c))
    const r = consolesOf(games, 3)
    expect(r.rows.map((x) => [x.name, x.count])).toEqual([['A', 1], ['B', 1], ['', 2]])
    expect(r.rows[2].source).toBeNull()
    expect(r.rows[2].games.map((g) => g.key)).toEqual(['ra:2', 'ra:3'])
    expect(r.consoles).toBe(4)
  })
})

describe('yearsBySource and monthTotals', () => {
  const list = [dated(game('steam', 1), '2024-04-02'), dated(game('psn', 2), '2024-07-05'), dated(game('ra', 3), '2026-04-09'), dated(game('ra', 4), '2026-07-09'), dated(game('ra', 5), '2026-07-10')]
  test('every year from the first to this one, split by platform', () => {
    expect(yearsBySource(list, 2026)).toEqual([
      { year: 2024, total: 2, bySource: { steam: 1, psn: 1 } },
      { year: 2025, total: 0, bySource: {} },
      { year: 2026, total: 3, bySource: { ra: 3 } },
    ])
  })
  test('the months adding up the years, and every month that ties for the most', () => {
    const r = monthTotals(list)
    expect(r).toMatchObject({ counts: [0, 0, 0, 2, 0, 0, 3, 0, 0, 0, 0, 0], top: [6], max: 3 })
    expect(r.games[6].map((d) => d.game.key)).toEqual(['ra:5', 'ra:4', 'psn:2'])
    expect(monthTotals(list.slice(0, 4)).top).toEqual([3, 6])
  })
  test('with no game there is no top month', () => {
    expect(monthTotals([])).toMatchObject({ top: [], max: 0 })
  })
})

describe('agesOf', () => {
  const list = [dated(game('ra', 1), '2026-01-01'), dated(game('ra', 2), '2026-01-01'), dated(game('ra', 3), '2026-01-01'), dated(game('psn', 4), '2026-01-01')]
  test('years from release to the 100 %, in steps of five, only for known years', () => {
    const r = agesOf(list, { 'ra:1': 1996, 'ra:2': 2023, 'ra:3': 1980, 'psn:9': 2000 })
    expect(r.counts).toEqual([1, 0, 0, 0, 0, 0, 2])
    expect(r).toMatchObject({ median: 30, of: 3, count: 4 })
    expect(r.games[0]).toEqual([{ game: list[1].game, release: 2023, finish: 2026 }])
    expect(r.games[6].map((a) => a.release)).toEqual([1996, 1980])
  })
  test('a game released after the day it was finished is age 0, a year of 0 is unknown, no years is no median', () => {
    expect(agesOf(list.slice(0, 2), { 'ra:1': 2027, 'ra:2': 0 })).toMatchObject({ counts: [1, 0, 0, 0, 0, 0, 0], of: 1, median: 0 })
    expect(agesOf(list, null)).toMatchObject({ of: 0, median: null })
  })
})
