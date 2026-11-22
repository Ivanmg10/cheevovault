import type { PerfectGame } from '@/utils/perfectGames'
import { parseUnlockTime, unlockDay } from '@/utils/dates'

/**
 * The numbers behind the collection page, from the games at 100 % and the day each got there. Pure: the page
 * gives it `buildPerfectGames`' games and `perfectDates`' dates (the one rule for what is finished), and a
 * game with no reliable date is left out of every count by time, never given today's.
 */

/** A game at 100 % with the day it got there, on the reader's own calendar ("2026-03-09"). */
export type DatedGame = { game: PerfectGame; day: string }

const DAY_MS = 86_400_000

/** Whole days from one day key to another (negative when it is before), on the calendar, so no zone moves it. */
export function dayDiff(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
}

/** The games that have a date, oldest first (a tie by title, so the order is stable). */
export function datedGames(games: PerfectGame[], dates: Map<string, string>, timeZone?: string): DatedGame[] {
  return games
    .flatMap((game) => {
      const date = dates.get(game.key)
      const day = unlockDay(date, timeZone)
      return day ? [{ game, day, at: parseUnlockTime(date) }] : []
    })
    .sort((a, b) => a.at - b.at || a.game.title.localeCompare(b.game.title))
    .map(({ game, day }) => ({ game, day }))
}

export type CalendarRow = { year: number; months: number[]; total: number }

/** Games per month, a row per year from the first one to this year, newest year first. Always at least this year's row. */
export function calendarRows(dated: DatedGame[], thisYear: number): CalendarRow[] {
  const first = dated.length ? Math.min(+dated[0].day.slice(0, 4), thisYear) : thisYear
  const last = Math.max(thisYear, dated.length ? +dated[dated.length - 1].day.slice(0, 4) : thisYear)
  const rows = new Map<number, number[]>()
  for (let year = last; year >= first; year--) rows.set(year, new Array(12).fill(0))
  for (const { day } of dated) rows.get(+day.slice(0, 4))![+day.slice(5, 7) - 1]++
  return [...rows].map(([year, months]) => ({ year, months, total: months.reduce((s, n) => s + n, 0) }))
}

/** The games of one year, newest first. */
export function gamesOfYear(dated: DatedGame[], year: number): DatedGame[] {
  return dated.filter((d) => +d.day.slice(0, 4) === year).reverse()
}

/** The games of one month (`month` 0 to 11), newest first. */
export function gamesOfMonth(dated: DatedGame[], year: number, month: number): DatedGame[] {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`
  return dated.filter((d) => d.day.startsWith(prefix)).reverse()
}

export type Pace = {
  year: number
  count: number
  /** The year before this one with the most games, when any had one. */
  bestBefore: { year: number; count: number } | null
  /** This year's count taken to its end at the same rate; null with no game yet this year. */
  projection: number | null
  last: DatedGame | null
  daysSinceLast: number | null
  /** Days between one game and the next this year, on average; null with fewer than two. */
  averageGap: number | null
}

/** This year's pace against the past: where it stands, where it is going, how long since the last. */
export function paceOf(dated: DatedGame[], today: string): Pace {
  const year = +today.slice(0, 4)
  const thisYear = dated.filter((d) => +d.day.slice(0, 4) === year)
  const perYear = new Map<number, number>()
  for (const { day } of dated) if (+day.slice(0, 4) < year) perYear.set(+day.slice(0, 4), (perYear.get(+day.slice(0, 4)) ?? 0) + 1)
  const bestBefore = [...perYear].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]
  const daysIn = dayDiff(`${year}-01-01`, `${year + 1}-01-01`)
  const sofar = dayDiff(`${year}-01-01`, today) + 1
  const last = dated.length ? dated[dated.length - 1] : null
  return {
    year,
    count: thisYear.length,
    bestBefore: bestBefore ? { year: bestBefore[0], count: bestBefore[1] } : null,
    projection: thisYear.length ? Math.round((thisYear.length / sofar) * daysIn) : null,
    last,
    daysSinceLast: last ? Math.max(0, dayDiff(last.day, today)) : null,
    averageGap: thisYear.length > 1 ? Math.round(dayDiff(thisYear[0].day, thisYear[thisYear.length - 1].day) / (thisYear.length - 1)) : null,
  }
}

/** Games per year from the first to this one, oldest first: the little bars under "this year". */
export function yearCounts(dated: DatedGame[], thisYear: number): { year: number; count: number }[] {
  return calendarRows(dated, thisYear).map(({ year, total }) => ({ year, count: total })).reverse()
}

export type GrowthPoint = {
  /** "2026-03". */
  month: string
  added: number
  /** Games at 100 % by the end of the month. */
  total: number
  /** The month's games, oldest first. */
  games: DatedGame[]
}

const monthAfter = (month: string) => {
  const y = +month.slice(0, 4)
  const m = +month.slice(5, 7)
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
}

/** Every month from the first game to today's with the games of it and the running total: a month with none is a flat step. */
export function growthByMonth(dated: DatedGame[], today: string): GrowthPoint[] {
  if (!dated.length) return []
  const byMonth = new Map<string, DatedGame[]>()
  for (const d of dated) byMonth.set(d.day.slice(0, 7), [...(byMonth.get(d.day.slice(0, 7)) ?? []), d])
  const end = today.slice(0, 7) > dated[dated.length - 1].day.slice(0, 7) ? today.slice(0, 7) : dated[dated.length - 1].day.slice(0, 7)
  const points: GrowthPoint[] = []
  let total = 0
  for (let month = dated[0].day.slice(0, 7); month <= end; month = monthAfter(month)) {
    const games = byMonth.get(month) ?? []
    total += games.length
    points.push({ month, added: games.length, total, games })
  }
  return points
}

export type Milestone = { n: number; game: DatedGame }

/** The 10th, the 25th and every 50th game, each with the game that made it. */
export function milestones(dated: DatedGame[]): Milestone[] {
  const out: Milestone[] = []
  for (let n = 10; n <= dated.length; n += n < 25 ? 15 : n < 50 ? 25 : 50) out.push({ n, game: dated[n - 1] })
  return out
}

/** The next round number of games (a multiple of 10) and how many are missing. */
export function nextMark(total: number): { mark: number; missing: number } {
  const mark = (Math.floor(total / 10) + 1) * 10
  return { mark, missing: mark - total }
}

/** Games finished on each weekday, Monday first. */
export function weekdayCounts(dated: DatedGame[]): number[] {
  const counts = new Array(7).fill(0)
  for (const { day } of dated) counts[(new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7]++
  return counts
}

export type Gap = { days: number; from: DatedGame; to: DatedGame }

/** The longest stretch between one game at 100 % and the next. Null with fewer than two. */
export function longestGap(dated: DatedGame[]): Gap | null {
  let best: Gap | null = null
  for (let i = 1; i < dated.length; i++) {
    const days = dayDiff(dated[i - 1].day, dated[i].day)
    if (!best || days > best.days) best = { days, from: dated[i - 1], to: dated[i] }
  }
  return best
}

export type MonthRun = { length: number; from: string; to: string }

/** The longest run of months in a row with a game at 100 %, and how many months have one at all. */
export function monthRun(dated: DatedGame[]): { run: MonthRun | null; months: number; since: string | null } {
  const months = [...new Set(dated.map((d) => d.day.slice(0, 7)))].sort()
  let run: MonthRun | null = null
  let length = 0
  let from = ''
  let previous = ''
  for (const month of months) {
    if (previous && monthAfter(previous) === month) length++
    else [length, from] = [1, month]
    if (!run || length >= run.length) run = { length, from, to: month }
    previous = month
  }
  return { run, months: months.length, since: months[0] ?? null }
}

export type Span = { game: PerfectGame; days: number; from: string; to: string }

/**
 * How long each game took from its first achievement to its last, for the games whose first day is known (the score
 * keeps it, `/api/collection/firsts`), shortest first. The first day is a UTC day and the last the player's own, so a
 * day apart at the edge counts as the same day; further apart than that, the dates disagree and the game is left out.
 */
export function spans(dated: DatedGame[], firsts: Record<string, string> | null): Span[] {
  if (!firsts) return []
  return dated
    .flatMap(({ game, day }) => {
      const from = firsts[game.key]
      const days = from ? dayDiff(from, day) : NaN
      return days >= -1 ? [{ game, days: Math.max(0, days), from, to: day }] : []
    })
    .sort((a, b) => a.days - b.days)
}

/** The shortest, the longest and the middle of some spans (already shortest first). Null with none. */
export function spanSummary(list: Span[]): { fastest: Span; slowest: Span; median: number } | null {
  if (!list.length) return null
  const mid = list.length >> 1
  return {
    fastest: list[0],
    slowest: list[list.length - 1],
    median: list.length % 2 ? list[mid].days : Math.round((list[mid - 1].days + list[mid].days) / 2),
  }
}
