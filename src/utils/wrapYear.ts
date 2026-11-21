import type { GameSource } from '@/types/game'
import type { RecentAchievement } from '@/types/types'
import type { WrapGame, WrapSnapshot, WrapUnlock } from '@/types/wrap'
import { addDays, dayIn, hourIn, mondayOf } from '@/utils/dates'
import { calcAllStreaks } from '@/utils/streaks'

/**
 * What the wrap page derives from a snapshot in the player's own zone (docs/wrap-plan.md → Days in the player's zone):
 * the snapshot keeps the year's unlocks themselves, and every figure that depends on which day or hour an unlock
 * fell on is counted here, in the browser, with the same helpers as the rest of the site. Pure: `zone` is the
 * browser's own when it is left out (an IANA name in tests).
 */

export type WrapBestDay = { day: string; n: number; top: { source: GameSource; gameId: number; n: number } }
export type WrapBestWeek = { from: string; to: string; n: number }
export type WrapLongestStreak = { days: number; start: string; end: string }

export type WrapYearFigures = {
  /** The unlocks of the player's year: 1 January to 24 December in their zone. */
  unlocks: WrapUnlock[]
  total: number
  bySource: Partial<Record<GameSource, number>>
  activeDays: number
  /** Unlocks per month, January first. */
  months: number[]
  /** Null when the year has one month only: a best month among one says nothing. */
  bestMonth: number | null
  bestDay: WrapBestDay | null
  /** Null when only one week has unlocks. */
  bestWeek: WrapBestWeek | null
  /** The longest run of days, null under two days. */
  streak: WrapLongestStreak | null
  /** Unlocks per hour of the day, midnight first. */
  hours: number[]
  peakHour: number | null
  /** The share (0 to 1) of unlocks between 00:00 and 05:59. */
  nightShare: number
  first: WrapUnlock | null
  last: WrapUnlock | null
  /** Unlocks per day ("2026-05-18"), for the year's calendar. */
  perDay: Record<string, number>
}

type Dated = { u: WrapUnlock; day: string }

/** The last day the wrap counts: it closes on 24 December. */
const lastDay = (year: number) => `${year}-12-24`

/** The unlocks of the year in the player's zone, dated; the snapshot's reach is wider (every zone's year) than any one zone's. */
function datedYear(unlocks: WrapUnlock[], year: number, zone?: string): Dated[] {
  const first = `${year}-01-01`
  const last = lastDay(year)
  return unlocks
    .map((u) => ({ u, day: dayIn(u[0] * 1000, zone) }))
    .filter(({ day }) => day >= first && day <= last)
    .sort((a, b) => a.u[0] - b.u[0])
}

/** The unlocks in the player's year: those after 24 December in their zone (or before 1 January) are dropped. */
export function unlocksOfYear(unlocks: WrapUnlock[], year: number, zone?: string): WrapUnlock[] {
  return datedYear(unlocks, year, zone).map(({ u }) => u)
}

const countBy = <K extends string | number>(items: Dated[], key: (d: Dated) => K): Map<K, number> => {
  const counts = new Map<K, number>()
  for (const d of items) counts.set(key(d), (counts.get(key(d)) ?? 0) + 1)
  return counts
}

/** The key with the most (the first of a tie), or null. */
function peakOf<K>(counts: Map<K, number>): { key: K; n: number } | null {
  let best: { key: K; n: number } | null = null
  for (const [key, n] of counts) if (!best || n > best.n) best = { key, n }
  return best
}

function bestDayOf(dated: Dated[], perDay: Map<string, number>): WrapBestDay | null {
  const peak = peakOf(perDay)
  if (!peak) return null
  const games = new Map<string, { source: GameSource; gameId: number; n: number }>()
  for (const { u, day } of dated) {
    if (day !== peak.key) continue
    const id = `${u[1]}:${u[2]}`
    const g = games.get(id) ?? { source: u[1], gameId: u[2], n: 0 }
    games.set(id, { ...g, n: g.n + 1 })
  }
  const top = peakOf(new Map([...games].map(([k, g]) => [k, g.n])))
  return { day: peak.key, n: peak.n, top: games.get(top!.key)! }
}

/** The calendar week (Monday to Sunday) with the most unlocks; null when there is one week only. */
function bestWeekOf(perDay: Map<string, number>): WrapBestWeek | null {
  const weeks = new Map<string, number>()
  for (const [day, n] of perDay) weeks.set(mondayOf(day), (weeks.get(mondayOf(day)) ?? 0) + n)
  const peak = weeks.size > 1 ? peakOf(weeks) : null
  return peak ? { from: peak.key, to: addDays(peak.key, 6), n: peak.n } : null
}

function longestStreakOf(unlocks: WrapUnlock[], zone?: string): WrapLongestStreak | null {
  const asAchievements = unlocks.map((u) => ({ Date: new Date(u[0] * 1000).toISOString() }) as RecentAchievement)
  const best = calcAllStreaks(asAchievements, zone)[0]
  return best && best.days >= 2 ? { days: best.days, start: best.start, end: best.end } : null
}

export function deriveYear(snapshot: Pick<WrapSnapshot, 'unlocks' | 'year'>, zone?: string): WrapYearFigures {
  const dated = datedYear(snapshot.unlocks, snapshot.year, zone)
  const unlocks = dated.map(({ u }) => u)
  const perDay = countBy(dated, (d) => d.day)
  const monthCounts = countBy(dated, (d) => Number(d.day.slice(5, 7)) - 1)
  const months = Array.from({ length: 12 }, (_, m) => monthCounts.get(m) ?? 0)
  const hourCounts = countBy(dated, (d) => hourIn(d.u[0] * 1000, zone))
  const hours = Array.from({ length: 24 }, (_, h) => hourCounts.get(h) ?? 0)
  const bySource: Partial<Record<GameSource, number>> = {}
  for (const u of unlocks) bySource[u[1]] = (bySource[u[1]] ?? 0) + 1
  const peakHour = peakOf(hourCounts)

  return {
    unlocks,
    total: unlocks.length,
    bySource,
    activeDays: perDay.size,
    months,
    bestMonth: monthCounts.size > 1 ? peakOf(monthCounts)!.key : null,
    bestDay: bestDayOf(dated, perDay),
    bestWeek: bestWeekOf(perDay),
    streak: longestStreakOf(unlocks, zone),
    hours,
    peakHour: peakHour?.key ?? null,
    nightShare: unlocks.length ? hours.slice(0, 6).reduce((a, b) => a + b, 0) / unlocks.length : 0,
    first: unlocks[0] ?? null,
    last: unlocks[unlocks.length - 1] ?? null,
    perDay: Object.fromEntries(perDay),
  }
}

/** The span of a game's unlocks in the year: how many days, and from which day to which. */
export function gameSpan(unlocks: WrapUnlock[], source: GameSource, id: number, zone?: string): { days: number; from: string; to: string } | null {
  const days = unlocks.filter((u) => u[1] === source && u[2] === id).map((u) => dayIn(u[0] * 1000, zone))
  if (!days.length) return null
  const sorted = [...new Set(days)].sort()
  return { days: sorted.length, from: sorted[0], to: sorted[sorted.length - 1] }
}

const byUnlocks = (a: WrapGame, b: WrapGame) => b.unlocks - a.unlocks || (b.minutes ?? 0) - (a.minutes ?? 0)
const byMinutes = (a: WrapGame, b: WrapGame) => (b.minutes ?? 0) - (a.minutes ?? 0) || b.unlocks - a.unlocks

/** Games with the most achievements of the year ("Con más logros", the game of the year by achievements); one platform, or all. */
export function mostUnlocked(games: WrapGame[], source?: GameSource, count = 8): WrapGame[] {
  return games.filter((g) => g.unlocks > 0 && (!source || g.source === source)).sort(byUnlocks).slice(0, count)
}

/** Games with hours in the year, most first; one platform, or all (RA keeps none). */
export function mostPlayed(games: WrapGame[], source?: GameSource, count = 8): WrapGame[] {
  return games.filter((g) => (g.minutes ?? 0) > 0 && (!source || g.source === source)).sort(byMinutes).slice(0, count)
}

/** "Más jugados" of a platform: its games by hours, or none when fewer than three have hours (a list of one or two says little). */
export function mostPlayedOf(games: WrapGame[], source: GameSource, count = 6): WrapGame[] {
  const played = mostPlayed(games, source, count)
  return mostPlayed(games, source, Infinity).length >= 3 ? played : []
}

/** The minutes played in total and how many games had hours, for a platform's "N hours in M games". */
export function playTotals(games: WrapGame[], source: GameSource): { minutes: number; games: number } {
  const played = games.filter((g) => g.source === source && (g.minutes ?? 0) > 0)
  return { minutes: played.reduce((a, g) => a + (g.minutes ?? 0), 0), games: played.length }
}

/** Hours from minutes, to the nearest hour, never 0 for a game that was played. */
export const hoursOf = (minutes: number) => Math.max(1, Math.round(minutes / 60))

/** Whether the hours in the snapshot cover the year's start: false when they began part way (then the page says since when). */
export function hoursStartedThisYear(snapshot: Pick<WrapSnapshot, 'hoursSince' | 'year'>): string | null {
  const since = snapshot.hoursSince
  return since && since > `${snapshot.year}-01-01` && since <= lastDay(snapshot.year) ? since : null
}

export type WrapArt = { source: GameSource; id: number; title: string; console: string | null; art: string | null }

/** The games whose covers dress the page's top and end: the year's biggest ones first, then those finished, each once. */
export function coverWall(snapshot: Pick<WrapSnapshot, 'games' | 'completed'>, count: number): WrapArt[] {
  const seen = new Set<string>()
  const wall: WrapArt[] = []
  for (const g of [...mostUnlocked(snapshot.games, undefined, count), ...snapshot.completed]) {
    const key = `${g.source}:${g.id}`
    if (!seen.has(key) && wall.length < count) {
      seen.add(key)
      wall.push({ source: g.source, id: g.id, title: g.title, console: g.console, art: g.art })
    }
  }
  return wall
}

/** A day of the year's calendar and its unlocks; null for the days of the first and last week that fall outside the year. */
export type WrapHeatCell = { day: string; n: number } | null

/** The year as weeks (Monday to Sunday), 1 January to 24 December, for the day-by-day calendar. */
export function heatWeeks(perDay: Record<string, number>, year: number): WrapHeatCell[][] {
  const first = `${year}-01-01`
  const last = lastDay(year)
  const weeks: WrapHeatCell[][] = []
  for (let monday = mondayOf(first); monday <= last; monday = addDays(monday, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((day) => (day >= first && day <= last ? { day, n: perDay[day] ?? 0 } : null)))
  }
  return weeks
}

/** How strongly a day is drawn: 0 for none, then four steps. */
export function heatLevel(n: number): 0 | 1 | 2 | 3 | 4 {
  return n <= 0 ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 25 ? 3 : 4
}

/** The longest streak of each platform on its own (two days or more), the biggest first: "each platform on its own" under the overall streak. */
export function streakBySource(unlocks: WrapUnlock[], zone?: string): (WrapLongestStreak & { source: GameSource })[] {
  const sources = [...new Set(unlocks.map((u) => u[1]))]
  return sources
    .flatMap((source) => {
      const streak = longestStreakOf(unlocks.filter((u) => u[1] === source), zone)
      return streak ? [{ source, ...streak }] : []
    })
    .sort((a, b) => b.days - a.days)
}
