import type { RecentAchievement } from '@/types/types'
import { localDay, parseUnlockTime } from '@/utils/dates'

/**
 * What the Activity section reads from the year of unlocks the streak already
 * loads (every platform, hidden consoles left out): when the person plays,
 * and this month against the last.
 *
 * Unlock dates come as UTC ("2026-10-17 18:30:00", every platform alike), so
 * each is read back as UTC and then counted in the browser's own time: an
 * unlock at 20:00 in Madrid is an evening, not 18:00.
 */

/** The moment of an unlock. */
export function unlockTime(a: Pick<RecentAchievement, 'Date'>): Date {
  return new Date(parseUnlockTime(a.Date))
}

/** Monday 0 … Sunday 6. */
const weekday = (d: Date) => (d.getDay() + 6) % 7

export type Habits = {
  total: number
  /** Unlocks per weekday, Monday first, and per hour of the day. */
  byDay: number[]
  byHour: number[]
  /** Unlocks per weekday and hour: `byDayHour[day][hour]`. */
  byDayHour: number[][]
  /** How many dates of each weekday had an unlock. */
  activeDays: number[]
  /** The busiest weekday and three-hour stretch, or null with no unlocks. */
  peak: { day: number; fromHour: number } | null
}

/** When the person unlocks things, by weekday and hour of the day. */
export function playHabits(achievements: Pick<RecentAchievement, 'Date'>[]): Habits {
  const byDay = Array<number>(7).fill(0)
  const byHour = Array<number>(24).fill(0)
  const byDayHour = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  const dates = Array.from({ length: 7 }, () => new Set<string>())
  for (const a of achievements) {
    const d = unlockTime(a)
    if (Number.isNaN(d.getTime())) continue
    byDay[weekday(d)]++
    byHour[d.getHours()]++
    byDayHour[weekday(d)][d.getHours()]++
    dates[weekday(d)].add(localDay(d))
  }
  const activeDays = dates.map((set) => set.size)
  const total = byDay.reduce((n, c) => n + c, 0)
  if (total === 0) return { total, byDay, byHour, byDayHour, activeDays, peak: null }

  const day = byDay.indexOf(Math.max(...byDay))
  // The busiest stretch of three hours, over the whole week: one lucky hour says little.
  const stretch = (h: number) => [0, 1, 2].reduce((n, i) => n + byHour[(h + i) % 24], 0)
  let fromHour = 0
  for (let h = 1; h < 24; h++) if (stretch(h) > stretch(fromHour)) fromHour = h
  return { total, byDay, byHour, byDayHour, activeDays, peak: { day, fromHour } }
}

export type MonthNumbers = { unlocks: number; games: number; days: number }
export type MonthCompare = {
  current: MonthNumbers
  previous: MonthNumbers
  /** How many days of each month are compared: today's date, capped at the length of last month. */
  throughDay: number
  /** The first of last month, local midnight. */
  previousMonth: Date
}

/**
 * This month so far against the same days of last month: on the 17th, the 1st
 * to the 17th of each, so half a month is not measured against a whole one.
 */
export function compareMonths(achievements: RecentAchievement[], now: Date): MonthCompare {
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastOfPrevious = new Date(now.getFullYear(), now.getMonth(), 0).getDate()
  const throughDay = Math.min(now.getDate(), lastOfPrevious)
  const previousEnd = new Date(previousMonth.getFullYear(), previousMonth.getMonth(), throughDay + 1)

  const count = (from: Date, to: Date): MonthNumbers => {
    const inRange = achievements.filter((a) => {
      const d = unlockTime(a)
      return d >= from && d < to
    })
    return {
      unlocks: inRange.length,
      games: new Set(inRange.map((a) => `${a.Source ?? 'ra'}:${a.GameID}`)).size,
      days: new Set(inRange.map((a) => localDay(unlockTime(a)))).size,
    }
  }
  return { current: count(start, now), previous: count(previousMonth, previousEnd), throughDay, previousMonth }
}

export type MonthPace = {
  /** Unlocks so far this month, added up day by day: one per day up to today's. */
  current: number[]
  /** The whole of last month, added up the same way. */
  previous: number[]
  /** How many days this month has. */
  daysInMonth: number
}

/** This month and the last, each added up day by day (local days): the pace of one against the whole of the other. */
export function monthPace(achievements: Pick<RecentAchievement, 'Date'>[], now: Date): MonthPace {
  const [y, m] = [now.getFullYear(), now.getMonth()]
  const current = Array<number>(now.getDate()).fill(0)
  const previous = Array<number>(new Date(y, m, 0).getDate()).fill(0)
  for (const a of achievements) {
    const d = unlockTime(a)
    if (d > now) continue
    const month = (d.getFullYear() - y) * 12 + d.getMonth() - m
    const into = month === 0 ? current : month === -1 ? previous : null
    if (into && d.getDate() <= into.length) into[d.getDate() - 1]++
  }
  const addUp = (days: number[]) => days.map(((sum) => (n: number) => (sum += n))(0))
  return { current: addUp(current), previous: addUp(previous), daysInMonth: new Date(y, m + 1, 0).getDate() }
}
