import type { PerfectGame } from '@/utils/perfectGames'
import type { DatedGame } from '@/utils/collectionStats'
import { agesOf, consolesOf, hardestOf, hoursAtFinish, hoursOf, hourSlots, minutesOnDay, monthTotals, yearsBySource, type HourRows } from './collectionCharts'

const game = (source: PerfectGame['source'], id: number, title = `${source} ${id}`, subtitle = source === 'steam' ? 'Steam' : 'PS4'): PerfectGame => ({ key: `${source}:${id}`, source, id, title, subtitle, hardcore: false })
const dated = (g: PerfectGame, day: string): DatedGame => ({ game: g, day })

describe('minutesOnDay', () => {
  const rows: [string, number][] = [['2026-11-21', 600], ['2026-11-25', 780], ['2026-12-02', 900]]
  test('the latest row on or before the day, whatever the order of the rows', () => {
    expect(minutesOnDay(rows, '2026-11-26')).toBe(780)
    expect(minutesOnDay([...rows].reverse(), '2026-11-26')).toBe(780)
  })
  test('a row on the day itself counts, the day boundary included', () => {
    expect(minutesOnDay(rows, '2026-11-25')).toBe(780)
    expect(minutesOnDay(rows, '2026-11-24')).toBe(600)
  })
  test('a day before the first row, or no rows at all, is unknown: the hours were not kept yet', () => {
    expect(minutesOnDay(rows, '2026-11-20')).toBeNull()
    expect(minutesOnDay([], '2026-11-30')).toBeNull()
    expect(minutesOnDay(undefined, '2026-11-30')).toBeNull()
  })
})

describe('hoursAtFinish', () => {
  const rows = { 'steam:1': [['2026-11-21', 600], ['2026-11-25', 780]], 'ra:3': [['2026-11-22', 0]], 'psn:CUSA1': [['2026-11-21', 300]], 'psn:CUSA2': [['2026-11-24', 120]] } as HourRows
  const playedAs = new Map([['psn:2', ['CUSA1', 'CUSA2']], ['psn:5', ['CUSA1']]])
  test('a game finished after the hours were kept has the total of its last row up to that day', () => {
    expect(hoursAtFinish(game('steam', 1), '2026-11-24', rows, playedAs)).toBe(600)
    expect(hoursAtFinish(game('steam', 1), '2026-12-01', rows, playedAs)).toBe(780)
  })
  test('a game finished before the first row is unknown, never its lifetime total', () => {
    expect(hoursAtFinish(game('steam', 1), '2026-10-01', rows, playedAs)).toBeNull()
  })
  test('zero minutes, no rows and Xbox are unknown', () => {
    expect(hoursAtFinish(game('ra', 3), '2026-11-30', rows, playedAs)).toBeNull()
    expect(hoursAtFinish(game('steam', 9), '2026-11-30', rows, playedAs)).toBeNull()
    expect(hoursAtFinish(game('xbox', 1), '2026-11-30', rows, playedAs)).toBeNull()
  })
  test('a PlayStation set adds its played titles, and one with a title not kept yet is unknown', () => {
    expect(hoursAtFinish(game('psn', 2), '2026-11-30', rows, playedAs)).toBe(420)
    expect(hoursAtFinish(game('psn', 2), '2026-11-22', rows, playedAs)).toBeNull()
    expect(hoursAtFinish(game('psn', 5), '2026-11-22', rows, playedAs)).toBe(300)
    expect(hoursAtFinish(game('psn', 7), '2026-11-30', rows, playedAs)).toBeNull()
  })
})

describe('hoursOf', () => {
  const games = [game('steam', 1), game('psn', 2), game('ra', 3), game('steam', 4)]
  const finished = (days: string[]) => games.map((g, i) => dated(g, days[i]))
  const rows = { 'steam:1': [['2026-11-21', 60]], 'ra:3': [['2026-11-22', 120], ['2026-11-28', 150]], 'psn:CUSA1': [['2026-11-21', 180]] } as HourRows
  const playedAs = new Map([['psn:2', ['CUSA1']]])
  test('only the games finished after the hours were kept: the most first, with total, middle and how many are known', () => {
    const r = hoursOf(games, finished(['2026-11-23', '2026-11-23', '2026-11-30', '2026-11-30']), rows, playedAs)
    expect(r.list.map((h) => [h.game.key, h.minutes, h.day])).toEqual([['psn:2', 180, '2026-11-23'], ['ra:3', 150, '2026-11-30'], ['steam:1', 60, '2026-11-23']])
    expect(r).toMatchObject({ total: 390, median: 150, of: 3, count: 4 })
  })
  test('a game finished before its hours were kept is left out, so the old ones are unknown', () => {
    const r = hoursOf(games, finished(['2026-10-01', '2026-11-23', '2026-11-21', '2026-11-30']), rows, playedAs)
    expect(r.list.map((h) => h.game.key)).toEqual(['psn:2'])
    expect(r).toMatchObject({ of: 1, count: 4 })
  })
  test('the middle of an even count is the mean of the two', () => {
    expect(hoursOf(games, finished(['2026-11-23', '2026-11-23', '2026-11-20', '2026-11-20']), rows, playedAs).median).toBe(120)
  })
  test('with no finishing day, no rows read yet or none known it is empty, not zero hours', () => {
    expect(hoursOf(games, [], rows, playedAs).of).toBe(0)
    expect(hoursOf(games, finished(['2026-11-23', '2026-11-23', '2026-11-23', '2026-11-23']), null)).toMatchObject({ list: [], total: 0, median: 0, of: 0, count: 4 })
    expect(hoursOf(games, finished(['2026-11-23', '2026-11-23', '2026-11-23', '2026-11-23']), {})).toMatchObject({ list: [], of: 0, count: 4 })
  })
})

describe('hardestOf', () => {
  const games = [game('psn', 1), game('psn', 2), game('psn', 3), game('steam', 4)]
  const fact = (rarity: number, hardness: number, platinum = false) => ({ rarity, platinum, hardness })
  const facts = { 'psn:1': fact(4.2, 0.6, true), 'psn:2': fact(1.6, 1.4, true), 'steam:9': fact(0.1, 3) }
  test('the hardest first, counting every finished game', () => {
    const r = hardestOf(games, facts)
    expect(r.list.map((h) => h.game.key)).toEqual(['psn:2', 'psn:1'])
    expect(r).toMatchObject({ of: 2, count: 4 })
  })
  test('the order is the hardness, not the share: a Steam game with a bigger share can rank above a rarer trophy', () => {
    const all = [...games, game('ra', 5, 'Zelda')]
    const r = hardestOf(all, { ...facts, 'steam:4': fact(8, 2.1), 'ra:5': fact(2.5, 1.1), 'psn:3': fact(0.5, 0.2) })
    expect(r.list.map((h) => h.game.key)).toEqual(['steam:4', 'psn:2', 'ra:5', 'psn:1', 'psn:3'])
    expect(r).toMatchObject({ of: 5, count: 5 })
  })
  test('a tie in hardness goes to the smaller share, then the title', () => {
    expect(hardestOf(games, { 'psn:1': fact(4, 1), 'psn:2': fact(2, 1), 'psn:3': fact(2, 1) }).list.map((h) => h.game.key)).toEqual(['psn:2', 'psn:3', 'psn:1'])
  })
  test('a game with a share but no hardness is not ranked, a fact for an unfinished game is ignored, and the list is capped', () => {
    expect(hardestOf(games, { 'psn:1': fact(4.2, 0), 'psn:2': fact(1.6, 1.4) }).of).toBe(1)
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
