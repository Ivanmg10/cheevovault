import type { GameSource } from '@/types/game'
import type { PerfectGame } from '@/utils/perfectGames'
import { yearCounts, type DatedGame } from '@/utils/collectionStats'
import { gameKey } from '@/utils/gameRef'
import { hourIn, parseUnlockTime } from '@/utils/dates'

/**
 * The data behind the collection page's charts, from the games at 100 % (`perfectGames.ts`) and what the app already
 * keeps: pure, and a game with no data for a chart is left out of it, never given a made-up value. Each chart says
 * "of N with data" from the `of` / `total` it returns.
 */

const median = (sorted: number[]) => (sorted.length % 2 ? sorted[sorted.length >> 1] : Math.round((sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2))

/** Minutes played by game key, from each platform's own hours; a game with none is not in it. */
export function playtimeByKey(
  steam: { id: number; playtimeForever: number }[],
  psn: { id: number; playtimeMinutes: number | null }[],
  xbox: { id: number; playtimeMinutes: number | null }[],
  ra: Record<string, number> | null,
): Map<string, number> {
  const minutes = new Map<string, number>()
  const add = (source: GameSource, id: number | string, m: number | null | undefined) => {
    if (m && m > 0) minutes.set(gameKey(source, Number(id)), m)
  }
  for (const g of steam) add('steam', g.id, g.playtimeForever)
  for (const g of psn) add('psn', g.id, g.playtimeMinutes)
  for (const g of xbox) add('xbox', g.id, g.playtimeMinutes)
  for (const [id, m] of Object.entries(ra ?? {})) add('ra', id, m)
  return minutes
}

export type GameHours = { game: PerfectGame; minutes: number }

/** The hours of each finished game that has them, the most first, with their total and middle (minutes) and how many have any. */
export function hoursOf(games: PerfectGame[], minutes: Map<string, number>): { list: GameHours[]; total: number; median: number; of: number; count: number } {
  const list = games.flatMap((game) => (minutes.has(game.key) ? [{ game, minutes: minutes.get(game.key)! }] : [])).sort((a, b) => b.minutes - a.minutes)
  return {
    list,
    total: list.reduce((sum, h) => sum + h.minutes, 0),
    median: list.length ? median(list.map((h) => h.minutes).reverse()) : 0,
    of: list.length,
    count: games.length,
  }
}

/** How rare the hardest trophy of a finished game is: its platinum when it has one, else its rarest earned one (share of players, 0 to 100). */
export type HardFacts = Record<string, { rarity: number; platinum: boolean }>
export type HardGame = { game: PerfectGame; rarity: number; platinum: boolean }

/** The rarest finished games, rarest first, with how many finished games of the platforms that keep it have the data. */
export function hardestOf(games: PerfectGame[], facts: HardFacts | null, limit = 6, platforms: GameSource[] = ['psn']): { list: HardGame[]; of: number; count: number } {
  const known = games.flatMap((game) => (facts?.[game.key] ? [{ game, ...facts[game.key] }] : [])).sort((a, b) => a.rarity - b.rarity || a.game.title.localeCompare(b.game.title))
  return { list: known.slice(0, limit), of: known.length, count: games.filter((g) => platforms.includes(g.source)).length }
}

/** Slots of the day, three hours each. */
export const SLOT_HOURS = 3
const SLOTS = 24 / SLOT_HOURS

/** Games finished in each three-hour slot of the day ("0 to 3 h" first), by the hour of the last achievement on the reader's clock. */
export function hourSlots(games: PerfectGame[], dates: Map<string, string>, timeZone?: string): { counts: number[]; total: number; top: number } {
  const counts = new Array(SLOTS).fill(0)
  for (const { key } of games) {
    const t = parseUnlockTime(dates.get(key))
    if (!Number.isNaN(t)) counts[Math.floor(hourIn(t, timeZone) / SLOT_HOURS)]++
  }
  const total = counts.reduce((sum, n) => sum + n, 0)
  return { counts, total, top: counts.indexOf(Math.max(...counts)) }
}

/** A console, the platform it is read from (null for the ones left together) and how many finished games. */
export type ConsoleRow = { name: string; source: GameSource | null; count: number }

/** Finished games per console, the most first; beyond `limit` rows the rest are one row with no name and no platform. */
export function consolesOf(games: PerfectGame[], limit = 8): { rows: ConsoleRow[]; consoles: number } {
  const by = new Map<string, ConsoleRow>()
  for (const { source, subtitle } of games) {
    const key = `${source}:${subtitle}`
    by.set(key, { name: subtitle, source, count: (by.get(key)?.count ?? 0) + 1 })
  }
  const all = [...by.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  if (all.length <= limit) return { rows: all, consoles: all.length }
  const rest = all.slice(limit - 1)
  return { rows: [...all.slice(0, limit - 1), { name: '', source: null, count: rest.reduce((sum, r) => sum + r.count, 0) }], consoles: all.length }
}

export type YearSplit = { year: number; total: number; bySource: Partial<Record<GameSource, number>> }

/** Games per year from the first to this one, oldest first, split by platform. */
export function yearsBySource(dated: DatedGame[], thisYear: number): YearSplit[] {
  return yearCounts(dated, thisYear).map(({ year, count }) => {
    const bySource: YearSplit['bySource'] = {}
    for (const { game, day } of dated) if (+day.slice(0, 4) === year) bySource[game.source] = (bySource[game.source] ?? 0) + 1
    return { year, total: count, bySource }
  })
}

/** Games per month of the year (January first), adding up the years, and the months with the most. */
export function monthTotals(dated: DatedGame[]): { counts: number[]; top: number[]; max: number } {
  const counts = new Array(12).fill(0)
  for (const { day } of dated) counts[+day.slice(5, 7) - 1]++
  const max = Math.max(...counts)
  return { counts, top: max > 0 ? counts.flatMap((n, i) => (n === max ? [i] : [])) : [], max }
}

/** Years of age are counted in steps of five, the last one open ("30 or more"). */
export const AGE_STEP = 5
export const AGE_BUCKETS = 7

/** Release year by game key, as the app already keeps it (the games of the player's groups); no year is 0 or absent. */
export type ReleaseYears = Record<string, number>

/** How old each game was when it got to 100 %, in steps of five years, with the middle age; only for games with a known release year. */
export function agesOf(dated: DatedGame[], years: ReleaseYears | null): { counts: number[]; median: number | null; of: number; count: number } {
  const counts = new Array(AGE_BUCKETS).fill(0)
  const ages = dated
    .flatMap(({ game, day }) => {
      const year = years?.[game.key] ?? 0
      return year > 0 ? [Math.max(0, +day.slice(0, 4) - year)] : []
    })
    .sort((a, b) => a - b)
  for (const age of ages) counts[Math.min(Math.floor(age / AGE_STEP), AGE_BUCKETS - 1)]++
  return { counts, median: ages.length ? median(ages) : null, of: ages.length, count: dated.length }
}
