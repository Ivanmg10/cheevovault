import {
  calendarRows, datedGames, dayDiff, gamesOfMonth, gamesOfYear, growthByMonth, longestGap, milestones, monthRun, nextMark, paceOf, spans, spanSummary, weekdayCounts, yearCounts,
  type DatedGame,
} from './collectionStats'
import type { PerfectGame } from './perfectGames'

const game = (id: number, title = `Game ${id}`): PerfectGame => ({ key: `ra:${id}`, source: 'ra', id, title, subtitle: 'SNES', hardcore: true })
const at = (id: number, day: string): DatedGame => ({ game: game(id), day })
const TODAY = '2026-11-20'

describe('datedGames', () => {
  test('the games with a date, oldest first, on the day of the player\'s own calendar', () => {
    const games = [game(1), game(2), game(3), game(4, 'A')]
    const dates = new Map([
      ['ra:1', '2026-03-09 10:00:00'],
      ['ra:2', '2025-06-09T10:00:00Z'],
      ['ra:4', '2026-03-09 10:00:00'],
    ])
    expect(datedGames(games, dates, 'UTC').map((d) => [d.game.id, d.day])).toEqual([[2, '2025-06-09'], [4, '2026-03-09'], [1, '2026-03-09']])
  })

  test('a late night in Madrid is that day, not the UTC one', () => {
    const dates = new Map([['ra:1', '2026-03-09 23:30:00']])
    expect(datedGames([game(1)], dates, 'Europe/Madrid')[0].day).toBe('2026-03-10')
  })

  test('a game with no date is left out, never given today\'s', () => {
    expect(datedGames([game(1)], new Map())).toEqual([])
  })
})

test('dayDiff counts calendar days both ways, across a change of clock', () => {
  expect(dayDiff('2026-03-09', '2026-03-14')).toBe(5)
  expect(dayDiff('2026-03-28', '2026-03-30')).toBe(2)
  expect(dayDiff('2026-03-14', '2026-03-09')).toBe(-5)
})

describe('calendarRows', () => {
  const dated = [at(1, '2024-03-02'), at(2, '2024-03-20'), at(3, '2026-01-05')]

  test('a row per year from the first to this one, newest first, with each month\'s count', () => {
    const rows = calendarRows(dated, 2026)
    expect(rows.map((r) => r.year)).toEqual([2026, 2025, 2024])
    expect(rows[2].months[2]).toBe(2)
    expect(rows[2].total).toBe(2)
    expect(rows[1].total).toBe(0)
    expect(rows[0].months[0]).toBe(1)
  })

  test('with no game there is still this year, empty', () => {
    expect(calendarRows([], 2026)).toEqual([{ year: 2026, months: new Array(12).fill(0), total: 0 }])
  })

  test('the games of a year come newest first', () => {
    expect(gamesOfYear(dated, 2024).map((d) => d.game.id)).toEqual([2, 1])
    expect(gamesOfYear(dated, 2025)).toEqual([])
  })

  test('the games of a month come newest first', () => {
    const month = [at(1, '2024-03-02'), at(2, '2024-03-20'), at(3, '2024-04-01'), at(4, '2025-03-05')]
    expect(gamesOfMonth(month, 2024, 2).map((d) => d.game.id)).toEqual([2, 1])
    expect(gamesOfMonth(month, 2024, 5)).toEqual([])
  })
})

describe('paceOf', () => {
  const dated = [at(1, '2024-03-02'), at(2, '2024-05-20'), at(3, '2025-01-05'), at(4, '2026-02-01'), at(5, '2026-02-11'), at(6, '2026-03-02')]

  test('this year against the best before it, the projection to December and how long since the last', () => {
    const pace = paceOf(dated, TODAY)
    expect(pace.count).toBe(3)
    expect(pace.bestBefore).toEqual({ year: 2024, count: 2 })
    expect(pace.projection).toBe(Math.round((3 / 324) * 365))
    expect(pace.last?.game.id).toBe(6)
    expect(pace.daysSinceLast).toBe(263)
    expect(pace.averageGap).toBe(15)
  })

  test('a tie between years goes to the newer one; no game before this year has no best', () => {
    expect(paceOf([at(1, '2023-01-01'), at(2, '2024-01-01')], TODAY).bestBefore).toEqual({ year: 2024, count: 1 })
    expect(paceOf([at(1, '2026-01-01')], TODAY).bestBefore).toBeNull()
  })

  test('with nothing this year there is no projection and no average, and with nothing at all no last', () => {
    expect(paceOf([at(1, '2025-01-01')], TODAY)).toMatchObject({ count: 0, projection: null, averageGap: null, daysSinceLast: 688 })
    expect(paceOf([], TODAY)).toMatchObject({ last: null, daysSinceLast: null })
  })

  test('a game dated after today (a clock a day ahead) is 0 days ago, never negative', () => {
    expect(paceOf([at(1, '2026-11-21')], TODAY).daysSinceLast).toBe(0)
  })

  test('the year\'s little bars run from the first year to this one, oldest first', () => {
    expect(yearCounts(dated, 2026)).toEqual([{ year: 2024, count: 2 }, { year: 2025, count: 1 }, { year: 2026, count: 3 }])
  })
})

describe('growthByMonth', () => {
  test('every month from the first game to today\'s, with its games and the running total', () => {
    const points = growthByMonth([at(1, '2026-08-02'), at(2, '2026-08-20'), at(3, '2026-10-05')], TODAY)
    expect(points.map((p) => [p.month, p.added, p.total])).toEqual([
      ['2026-08', 2, 2], ['2026-09', 0, 2], ['2026-10', 1, 3], ['2026-11', 0, 3],
    ])
    expect(points[0].games.map((d) => d.game.id)).toEqual([1, 2])
  })

  test('across a new year, and up to the last game when it is after today', () => {
    expect(growthByMonth([at(1, '2025-11-30')], TODAY).map((p) => p.month).slice(0, 3)).toEqual(['2025-11', '2025-12', '2026-01'])
    expect(growthByMonth([at(1, '2027-01-02')], TODAY)).toHaveLength(1)
  })

  test('nothing finished is no points', () => {
    expect(growthByMonth([], TODAY)).toEqual([])
  })
})

describe('milestones and the next mark', () => {
  const many = Array.from({ length: 105 }, (_, i) => at(i + 1, '2026-01-01'))

  test('the 10th, the 25th, every 50th, each with its game', () => {
    expect(milestones(many).map((m) => [m.n, m.game.game.id])).toEqual([[10, 10], [25, 25], [50, 50], [100, 100]])
    expect(milestones(many.slice(0, 9))).toEqual([])
  })

  test('the next round number of games and how many are missing', () => {
    expect(nextMark(37)).toEqual({ mark: 40, missing: 3 })
    expect(nextMark(40)).toEqual({ mark: 50, missing: 10 })
    expect(nextMark(0)).toEqual({ mark: 10, missing: 10 })
  })
})

test('weekdayCounts starts on Monday', () => {
  // 2026-11-16 is a Monday, 2026-11-22 a Sunday.
  expect(weekdayCounts([at(1, '2026-11-16'), at(2, '2026-11-16'), at(3, '2026-11-22')])).toEqual([2, 0, 0, 0, 0, 0, 1])
})

describe('longestGap', () => {
  test('the longest stretch between two games, with both', () => {
    const gap = longestGap([at(1, '2026-01-01'), at(2, '2026-01-04'), at(3, '2026-03-04'), at(4, '2026-03-05')])
    expect(gap).toMatchObject({ days: 59, from: { game: { id: 2 } }, to: { game: { id: 3 } } })
  })

  test('fewer than two games has none', () => {
    expect(longestGap([at(1, '2026-01-01')])).toBeNull()
  })
})

describe('monthRun', () => {
  test('the longest run of months in a row, across a new year, and how many months have a game', () => {
    const dated = [at(1, '2025-11-03'), at(2, '2025-12-03'), at(3, '2026-01-03'), at(4, '2026-01-20'), at(5, '2026-04-03'), at(6, '2026-05-03')]
    expect(monthRun(dated)).toEqual({ run: { length: 3, from: '2025-11', to: '2026-01' }, months: 5, since: '2025-11' })
  })

  test('of equal runs the newer one is the one shown', () => {
    expect(monthRun([at(1, '2026-01-03'), at(2, '2026-02-03'), at(3, '2026-05-03'), at(4, '2026-06-03')]).run).toEqual({ length: 2, from: '2026-05', to: '2026-06' })
  })

  test('nothing finished has no run', () => {
    expect(monthRun([])).toEqual({ run: null, months: 0, since: null })
  })
})

describe('spans', () => {
  const dated = [at(1, '2026-03-09'), at(2, '2026-03-20'), at(3, '2026-04-02'), at(4, '2026-04-10'), at(5, '2026-04-11')]
  const firsts = { 'ra:1': '2026-03-07', 'ra:2': '2026-03-09', 'ra:3': '2026-04-02', 'ra:4': '2026-04-11', 'ra:5': '2026-04-13' }

  test('how long each took, shortest first, for the games whose first day is known', () => {
    const list = spans([...dated, at(6, '2026-05-01')], firsts)
    expect(list.map((s) => [s.game.id, s.days])).toEqual([[3, 0], [4, 0], [1, 2], [2, 11]])
  })

  test('a first day one day after the last (a UTC day against the player\'s own) is the same day; further apart is left out', () => {
    expect(spans(dated, firsts).find((s) => s.game.id === 4)?.days).toBe(0)
    expect(spans(dated, firsts).find((s) => s.game.id === 5)).toBeUndefined()
  })

  test('without the first days there are no spans', () => {
    expect(spans(dated, null)).toEqual([])
  })

  test('the shortest, the longest and the middle (the mean of two when there is no one in the middle)', () => {
    const list = spans(dated, firsts)
    expect(spanSummary(list)).toMatchObject({ fastest: { game: { id: 3 } }, slowest: { game: { id: 2 } }, median: 1 })
    expect(spanSummary(list.slice(0, 3))?.median).toBe(0)
    expect(spanSummary([])).toBeNull()
  })
})
