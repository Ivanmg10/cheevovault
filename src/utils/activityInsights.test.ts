import { compareMonths, monthPace, playHabits, unlockTime } from './activityInsights'
import { localDay } from './dates'
import type { RecentAchievement } from '@/types/types'

// Every date here is built in local time and written out as UTC, as the feed sends them,
// so the tests hold in any time zone.
const utc = (d: Date) => d.toISOString().replace('T', ' ').slice(0, 19)
const unlock = (local: Date, over: Partial<RecentAchievement> = {}) =>
  ({ Date: utc(local), GameID: 1, GameTitle: 'Game', ConsoleName: 'PS4', Points: 0, ...over }) as RecentAchievement

test('an unlock is read as UTC and counted in local time', () => {
  const local = new Date(2026, 9, 17, 20, 15)
  expect(unlockTime(unlock(local)).getTime()).toBe(local.getTime())
  expect(localDay(local)).toBe('2026-10-17')
})

describe('playHabits', () => {
  test('counts by weekday (Monday first) and by hour, and finds the busiest day and three hours', () => {
    // 2026-10-18 is a Sunday.
    const sunday = (h: number) => unlock(new Date(2026, 9, 18, h))
    const habits = playHabits([sunday(18), sunday(19), sunday(19), sunday(20), unlock(new Date(2026, 9, 12, 9))])
    expect(habits.total).toBe(5)
    expect(habits.peak).toEqual({ day: 6, fromHour: 18 })
    expect(habits.byDay).toEqual([1, 0, 0, 0, 0, 0, 4])
    expect(habits.byHour[19]).toBe(2)
    expect(habits.byHour.reduce((n, c) => n + c, 0)).toBe(5)
    expect(habits.byDayHour[6][19]).toBe(2)
    expect(habits.byDayHour[0][9]).toBe(1)
    expect(habits.activeDays).toEqual([1, 0, 0, 0, 0, 0, 1])
  })

  test('counts each date of a weekday once', () => {
    const habits = playHabits([unlock(new Date(2026, 9, 18, 10)), unlock(new Date(2026, 9, 18, 11)), unlock(new Date(2026, 9, 25, 10))])
    expect(habits.activeDays[6]).toBe(2)
  })

  test('nothing unlocked, no peak', () => {
    expect(playHabits([])).toMatchObject({ total: 0, peak: null })
  })
})

describe('compareMonths', () => {
  const now = new Date(2026, 9, 17, 12)

  test('this month so far against the same days of last month', () => {
    const list = [
      unlock(new Date(2026, 9, 2, 10), { GameID: 1 }),
      unlock(new Date(2026, 9, 2, 11), { GameID: 2 }),
      unlock(new Date(2026, 9, 16, 22), { GameID: 2 }),
      unlock(new Date(2026, 8, 5, 10), { GameID: 3 }),
      // The 20th of September is past the 17th: not compared.
      unlock(new Date(2026, 8, 20, 10), { GameID: 4 }),
    ]
    const c = compareMonths(list, now)
    expect(c.current).toEqual({ unlocks: 3, games: 2, days: 2 })
    expect(c.previous).toEqual({ unlocks: 1, games: 1, days: 1 })
    expect(c.throughDay).toBe(17)
    expect(c.previousMonth).toEqual(new Date(2026, 8, 1))
  })

  test('an RA game and a Steam app with the same number are two games', () => {
    const c = compareMonths([unlock(new Date(2026, 9, 3), { GameID: 9 }), unlock(new Date(2026, 9, 3), { GameID: 9, Source: 'steam' })], now)
    expect(c.current.games).toBe(2)
  })

  test('on the 31st, a 30-day month is compared whole', () => {
    expect(compareMonths([], new Date(2026, 9, 31, 12)).throughDay).toBe(30)
  })
})

describe('monthPace', () => {
  const now = new Date(2026, 9, 3, 12)

  test('adds this month up day by day to today, and the whole of the last', () => {
    const pace = monthPace(
      [
        unlock(new Date(2026, 9, 1, 10)),
        unlock(new Date(2026, 9, 3, 9)),
        unlock(new Date(2026, 9, 3, 11)),
        unlock(new Date(2026, 8, 30, 23)),
        unlock(new Date(2026, 8, 2, 8)),
        // Two months back and later today: neither counts.
        unlock(new Date(2026, 7, 31, 8)),
        unlock(new Date(2026, 9, 3, 20)),
      ],
      now,
    )
    expect(pace.current).toEqual([1, 1, 3])
    expect(pace.previous).toHaveLength(30)
    expect(pace.previous[0]).toBe(0)
    expect(pace.previous[1]).toBe(1)
    expect(pace.previous[29]).toBe(2)
    expect(pace.daysInMonth).toBe(31)
  })

  test('in January the last month is December of the year before', () => {
    const pace = monthPace([unlock(new Date(2025, 11, 31, 10))], new Date(2026, 0, 2, 12))
    expect(pace.previous).toHaveLength(31)
    expect(pace.previous[30]).toBe(1)
    expect(pace.current).toEqual([0, 0])
  })
})
