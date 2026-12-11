import { wrapSnapshot, OWNER } from '@/test-utils/wrapFixtures'
import type { WrapGame, WrapUnlock } from '@/types/wrap'
import { deriveYear, gameSpan, hoursOf, hoursStartedThisYear, mostPlayed, mostPlayedOf, coverWall, heatLevel, heatWeeks, mostUnlocked, streakBySource, playTotals, unlocksOfYear } from './wrapYear'

const at = (iso: string, source: WrapUnlock[1] = 'ra', gameId = 1): WrapUnlock => [Date.parse(iso) / 1000, source, gameId, `k${iso}`]
const game = (over: Partial<WrapGame>): WrapGame => ({ source: 'steam', id: 1, title: 'G', console: null, art: null, unlocks: 0, minutes: null, isNew: false, ...over })

describe('unlocksOfYear: the players own year, 1 January to 24 December in their zone', () => {
  const unlocks = [at('2025-12-31T20:00:00Z'), at('2026-01-01T01:00:00Z'), at('2026-12-24T22:00:00Z'), at('2026-12-25T01:00:00Z')]

  test('UTC drops what is on the 25th and the 31st', () => {
    expect(unlocksOfYear(unlocks, 2026, 'UTC').map((u) => u[0])).toEqual([unlocks[1][0], unlocks[2][0]])
  })

  test('a zone ahead reaches the 25th earlier and the 1st earlier', () => {
    // 22:00 UTC on the 24th is already the 25th in Tokyo; 20:00 UTC on 31 Dec is already 1 Jan there.
    expect(unlocksOfYear(unlocks, 2026, 'Asia/Tokyo').map((u) => u[0])).toEqual([unlocks[0][0], unlocks[1][0]])
  })

  test('a zone behind keeps the evening of the 24th and loses the 1sts first hours', () => {
    expect(unlocksOfYear(unlocks, 2026, 'America/Los_Angeles').map((u) => u[0])).toEqual([unlocks[2][0], unlocks[3][0]])
  })
})

describe('deriveYear on the owners year', () => {
  const figures = deriveYear(wrapSnapshot(), 'UTC')

  test('counts the unlocks and each platforms', () => {
    expect(figures.total).toBe(OWNER.total)
    expect(figures.bySource).toEqual({ ra: OWNER.ra, psn: OWNER.psn, steam: OWNER.steam })
  })

  test('months add up to the total, with December empty and May the best', () => {
    expect(figures.months).toHaveLength(12)
    expect(figures.months.reduce((a, b) => a + b, 0)).toBe(OWNER.total)
    expect(figures.months[3]).toBe(352)
    expect(figures.months[11]).toBe(0)
    expect(figures.bestMonth).toBe(4)
  })

  test('hours of the day add up and the night share is the first six', () => {
    expect(figures.hours).toHaveLength(24)
    expect(figures.hours.reduce((a, b) => a + b, 0)).toBe(OWNER.total)
    expect(figures.nightShare).toBeCloseTo(figures.hours.slice(0, 6).reduce((a, b) => a + b, 0) / OWNER.total)
    expect(figures.hours[figures.peakHour!]).toBe(Math.max(...figures.hours))
  })

  test('a best day, a best week, a streak, a first and a last', () => {
    expect(figures.bestDay!.n).toBe(Math.max(...Object.values(figures.perDay)))
    expect(figures.bestWeek!.n).toBeGreaterThanOrEqual(figures.bestDay!.n)
    expect(figures.streak!.days).toBeGreaterThanOrEqual(2)
    expect(figures.first![0]).toBeLessThan(figures.last![0])
    expect(figures.activeDays).toBe(Object.keys(figures.perDay).length)
  })
})

describe('deriveYear on small years', () => {
  test('one active day: a best day, and no best week, month or streak among one', () => {
    const f = deriveYear({ year: 2026, unlocks: [at('2026-11-10T10:00:00Z'), at('2026-11-10T11:00:00Z', 'ra', 2)] }, 'UTC')
    expect(f.bestDay).toEqual({ day: '2026-11-10', n: 2, top: { source: 'ra', gameId: 1, n: 1 } })
    expect(f.bestWeek).toBeNull()
    expect(f.bestMonth).toBeNull()
    expect(f.streak).toBeNull()
  })

  test('no unlocks at all: nothing to say, nothing thrown', () => {
    const f = deriveYear({ year: 2026, unlocks: [] }, 'UTC')
    expect(f).toMatchObject({ total: 0, bestDay: null, bestWeek: null, streak: null, first: null, last: null, peakHour: null, nightShare: 0 })
  })

  test('the best day names its game, the streak counts consecutive days, the week runs Monday to Sunday', () => {
    const f = deriveYear({ year: 2026, unlocks: [at('2026-05-11T10:00:00Z', 'ra', 7), at('2026-05-12T10:00:00Z', 'ra', 7), at('2026-05-12T11:00:00Z', 'ra', 7), at('2026-05-12T12:00:00Z', 'steam', 9), at('2026-05-13T10:00:00Z'), at('2026-06-20T10:00:00Z')] }, 'UTC')
    expect(f.bestDay).toMatchObject({ day: '2026-05-12', n: 3, top: { source: 'ra', gameId: 7, n: 2 } })
    expect(f.streak).toEqual({ days: 3, start: '2026-05-11', end: '2026-05-13' })
    expect(f.bestWeek).toEqual({ from: '2026-05-11', to: '2026-05-17', n: 5 })
    expect(f.bestMonth).toBe(4)
  })

  test('a day is the zones: 00:50 in Madrid is that day, not the UTC day before', () => {
    const f = deriveYear({ year: 2026, unlocks: [at('2026-05-11T22:50:00Z')] }, 'Europe/Madrid')
    expect(f.bestDay!.day).toBe('2026-05-12')
    expect(f.hours[0]).toBe(1)
  })
})

describe('the games', () => {
  const games = [
    game({ id: 1, source: 'ra', unlocks: 121 }),
    game({ id: 2, source: 'ra', unlocks: 117 }),
    game({ id: 3, source: 'steam', unlocks: 11, minutes: 31 * 60 }),
    game({ id: 4, source: 'steam', unlocks: 29, minutes: 16 * 60 }),
    game({ id: 5, source: 'steam', unlocks: 0, minutes: 90 }),
    game({ id: 6, source: 'psn', unlocks: 5, minutes: 600 }),
    game({ id: 7, source: 'psn', unlocks: 9, minutes: 300 }),
    game({ id: 8, source: 'steam', unlocks: 0, minutes: null }),
  ]

  test('"Con más logros": most unlocks first, one platform or all, none that had no unlock', () => {
    expect(mostUnlocked(games, 'ra').map((g) => g.id)).toEqual([1, 2])
    expect(mostUnlocked(games).map((g) => g.id).slice(0, 3)).toEqual([1, 2, 4])
    expect(mostUnlocked(games).every((g) => g.unlocks > 0)).toBe(true)
  })

  test('by hours: only games with hours, most first', () => {
    expect(mostPlayed(games).map((g) => g.id)).toEqual([3, 4, 6, 7, 5])
    expect(mostPlayed(games, 'psn').map((g) => g.id)).toEqual([6, 7])
  })

  test('"Más jugados" of a platform needs three games with hours; fewer is none', () => {
    expect(mostPlayedOf(games, 'steam').map((g) => g.id)).toEqual([3, 4, 5])
    expect(mostPlayedOf(games, 'psn')).toEqual([])
    expect(mostPlayedOf(games, 'ra')).toEqual([])
  })

  test('hours in total and in how many games; at least an hour for a game that was played', () => {
    expect(playTotals(games, 'steam')).toEqual({ minutes: 31 * 60 + 16 * 60 + 90, games: 3 })
    expect(hoursOf(46 * 60 + 20)).toBe(46)
    expect(hoursOf(10)).toBe(1)
  })

  test('a games span: its days and from which to which', () => {
    const unlocks = [at('2026-05-14T10:00:00Z', 'ra', 1), at('2026-05-14T12:00:00Z', 'ra', 1), at('2026-05-24T10:00:00Z', 'ra', 1), at('2026-05-30T10:00:00Z', 'ra', 2)]
    expect(gameSpan(unlocks, 'ra', 1, 'UTC')).toEqual({ days: 2, from: '2026-05-14', to: '2026-05-24' })
    expect(gameSpan(unlocks, 'ra', 99, 'UTC')).toBeNull()
  })
})

test('hours that began part way through the year say since when; a year of them, or none, say nothing', () => {
  expect(hoursStartedThisYear({ year: 2026, hoursSince: '2026-11-21' })).toBe('2026-11-21')
  expect(hoursStartedThisYear({ year: 2027, hoursSince: '2026-11-21' })).toBeNull()
  expect(hoursStartedThisYear({ year: 2026, hoursSince: '2026-01-01' })).toBeNull()
  expect(hoursStartedThisYear({ year: 2026, hoursSince: null })).toBeNull()
})

test('the cover wall: the biggest games of the year, then the finished ones, each once and no more than asked', () => {
  const snapshot = wrapSnapshot()
  const wall = coverWall(snapshot, 6)
  expect(wall).toHaveLength(6)
  expect(wall[0]).toMatchObject({ source: 'ra', id: 1 })
  expect(new Set(wall.map((g) => `${g.source}:${g.id}`)).size).toBe(6)
  const small = coverWall({ games: [game({ id: 1, unlocks: 3 })], completed: [{ source: 'steam', id: 1, title: 'G', console: null, art: null, at: '', kind: 'perfect' }, { source: 'psn', id: 2, title: 'H', console: null, art: null, at: '', kind: 'platinum' }] }, 10)
  expect(small.map((g) => `${g.source}:${g.id}`)).toEqual(['steam:1', 'psn:2'])
})

test('the calendar: weeks from Monday, only 1 January to 24 December, each day with its unlocks', () => {
  const weeks = heatWeeks({ '2026-01-01': 3, '2026-12-24': 9 }, 2026)
  expect(weeks.every((w) => w.length === 7)).toBe(true)
  // 1 January 2026 is a Thursday: the first week starts on 29 December and its first three cells are outside the year.
  expect(weeks[0].map((c) => c?.day ?? null)).toEqual([null, null, null, '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04'])
  expect(weeks[0][3]).toEqual({ day: '2026-01-01', n: 3 })
  const cells = weeks.flat().filter(Boolean)
  expect(cells).toHaveLength(358)
  expect(cells[cells.length - 1]).toEqual({ day: '2026-12-24', n: 9 })
})

test('a day is drawn in four steps, none for no unlock', () => {
  expect([0, 1, 4, 5, 9, 10, 24, 25, 80].map(heatLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4])
})

test('each platform keeps its own longest streak, the longest first, and one with no two days in a row has none', () => {
  const unlocks = [at('2026-05-01T10:00:00Z', 'ra'), at('2026-05-02T10:00:00Z', 'ra'), at('2026-05-03T10:00:00Z', 'ra'), at('2026-05-01T10:00:00Z', 'steam'), at('2026-05-02T10:00:00Z', 'steam'), at('2026-05-10T10:00:00Z', 'psn')]
  expect(streakBySource(unlocks, 'UTC')).toEqual([
    { source: 'ra', days: 3, start: '2026-05-01', end: '2026-05-03' },
    { source: 'steam', days: 2, start: '2026-05-01', end: '2026-05-02' },
  ])
  expect(streakBySource([], 'UTC')).toEqual([])
})
