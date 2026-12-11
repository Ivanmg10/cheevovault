import type { GameSource } from '@/types/game'
import type { PerfectGame } from '@/utils/perfectGames'
import { yearCounts, type DatedGame } from '@/utils/collectionStats'
import { hourIn, parseUnlockTime } from '@/utils/dates'

/**
 * The data behind the collection page's charts, from the games at 100 % (`perfectGames.ts`) and what the app already
 * keeps: pure, and a game with no data for a chart is left out of it, never given a made-up value. Each chart says
 * "of N with data" from the `of` / `total` it returns.
 */

const median = (sorted: number[]) => (sorted.length % 2 ? sorted[sorted.length >> 1] : Math.round((sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2))

/**
 * The hours kept per day (`playtime_days`) by the key the table uses, `source:game_key` ("steam:620", "ra:5", and for
 * PlayStation the played title, "psn:CUSA04893_00"), each as `[UTC day, total minutes][]`.
 */
export type HourRows = Record<string, [string, number][]>

/**
 * A game's total minutes on `day` ("2026-03-09"): its latest row on or before it, null when it has none (the app
 * began keeping its hours later, so the total then is not known). The row is dated by the UTC day it was read and
 * `day` is the player's own: compared as plain day strings, so a night owl's late finish can read a row one day
 * early or late, at most.
 */
export function minutesOnDay(rows: [string, number][] | undefined, day: string): number | null {
  let at = ''
  let minutes: number | null = null
  for (const [d, m] of rows ?? []) {
    if (d <= day && d >= at) {
      at = d
      minutes = m
    }
  }
  return minutes
}

/** The hours a finished game had when it got to 100 %: from the rows kept on or before that day, else unknown (null). A trophy set adds its played titles', and one with no row yet makes it unknown. */
export function hoursAtFinish(game: PerfectGame, day: string, rows: HourRows, playedAs: ReadonlyMap<string, string[]>): number | null {
  const keys = game.source === 'psn' ? (playedAs.get(game.key) ?? []).map((t) => `psn:${t}`) : game.source === 'xbox' ? [] : [game.key]
  if (!keys.length) return null
  let sum = 0
  for (const key of keys) {
    const minutes = minutesOnDay(rows[key], day)
    if (minutes === null) return null
    sum += minutes
  }
  return sum > 0 ? sum : null
}

/** A finished game with the minutes it took to get to 100 % and the day it got there. */
export type GameHours = { game: PerfectGame; minutes: number; day: string }

/**
 * The hours each finished game took to reach 100 %, the most first, with their total and middle (minutes), how many
 * are known (`of`) and how many games are finished (`count`). A game finished before its hours were kept is unknown,
 * never estimated and never given its lifetime total (the platforms only report that): the rest is "unknown".
 */
export function hoursOf(games: PerfectGame[], dated: DatedGame[], rows: HourRows | null, playedAs: ReadonlyMap<string, string[]> = new Map()): { list: GameHours[]; total: number; median: number; of: number; count: number } {
  const list = (rows ? dated : []).flatMap(({ game, day }) => {
    const minutes = hoursAtFinish(game, day, rows!, playedAs)
    return minutes === null ? [] : [{ game, minutes, day }]
  }).sort((a, b) => b.minutes - a.minutes || a.game.title.localeCompare(b.game.title))
  return {
    list,
    total: list.reduce((sum, h) => sum + h.minutes, 0),
    median: list.length ? median(list.map((h) => h.minutes).reverse()) : 0,
    of: list.length,
    count: games.length,
  }
}

/**
 * How hard the hardest achievement of a finished game is. `hardness` is the Vault Points' own measure, log10(1 / its
 * rarity relative to the game's most common achievement), so a trophy %, a Steam global % and an RA share compare:
 * 1 is "ten times rarer than the commonest", 2 a hundred times. `rarity` is the share of players to show (a PlayStation
 * game's platinum when it has one, else its rarest earned achievement; 0 to 100).
 */
export type HardFacts = Record<string, { rarity: number; platinum: boolean; hardness: number }>
export type HardGame = { game: PerfectGame; rarity: number; platinum: boolean; hardness: number }

/** The hardest finished games of every platform, hardest first (by `hardness`), with how many of the finished games have the data. */
export function hardestOf(games: PerfectGame[], facts: HardFacts | null, limit = 6): { list: HardGame[]; of: number; count: number } {
  const known = games.flatMap((game) => {
    const fact = facts?.[game.key]
    return fact && fact.hardness > 0 ? [{ game, ...fact }] : []
  }).sort((a, b) => b.hardness - a.hardness || a.rarity - b.rarity || a.game.title.localeCompare(b.game.title))
  return { list: known.slice(0, limit), of: known.length, count: games.length }
}

/** Slots of the day, three hours each. */
export const SLOT_HOURS = 3
const SLOTS = 24 / SLOT_HOURS

/** Games finished in each three-hour slot of the day ("0 to 3 h" first), by the hour of the last achievement on the reader's clock, with the games of each. */
export function hourSlots(games: PerfectGame[], dates: Map<string, string>, timeZone?: string): { counts: number[]; games: PerfectGame[][]; total: number; top: number } {
  const counts = new Array(SLOTS).fill(0)
  const inSlot: PerfectGame[][] = Array.from({ length: SLOTS }, () => [])
  for (const game of games) {
    const t = parseUnlockTime(dates.get(game.key))
    if (Number.isNaN(t)) continue
    const slot = Math.floor(hourIn(t, timeZone) / SLOT_HOURS)
    counts[slot]++
    inSlot[slot].push(game)
  }
  const total = counts.reduce((sum, n) => sum + n, 0)
  return { counts, games: inSlot, total, top: counts.indexOf(Math.max(...counts)) }
}

/** A console, the platform it is read from (null for the ones left together), how many finished games and which. */
export type ConsoleRow = { name: string; source: GameSource | null; count: number; games: PerfectGame[] }

/** Finished games per console, the most first; beyond `limit` rows the rest are one row with no name and no platform. */
export function consolesOf(games: PerfectGame[], limit = 8): { rows: ConsoleRow[]; consoles: number } {
  const by = new Map<string, ConsoleRow>()
  for (const game of games) {
    const { source, subtitle } = game
    const key = `${source}:${subtitle}`
    const row = by.get(key)
    by.set(key, { name: subtitle, source, count: (row?.count ?? 0) + 1, games: [...(row?.games ?? []), game] })
  }
  const all = [...by.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  if (all.length <= limit) return { rows: all, consoles: all.length }
  const rest = all.slice(limit - 1)
  return { rows: [...all.slice(0, limit - 1), { name: '', source: null, count: rest.reduce((sum, r) => sum + r.count, 0), games: rest.flatMap((r) => r.games) }], consoles: all.length }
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

/** Games per month of the year (January first), adding up the years, the months with the most, and each month's games (newest first). */
export function monthTotals(dated: DatedGame[]): { counts: number[]; games: DatedGame[][]; top: number[]; max: number } {
  const counts = new Array(12).fill(0)
  const games: DatedGame[][] = Array.from({ length: 12 }, () => [])
  for (const d of [...dated].reverse()) {
    const month = +d.day.slice(5, 7) - 1
    counts[month]++
    games[month].push(d)
  }
  const max = Math.max(...counts)
  return { counts, games, top: max > 0 ? counts.flatMap((n, i) => (n === max ? [i] : [])) : [], max }
}

/** Years of age are counted in steps of five, the last one open ("30 or more"). */
export const AGE_STEP = 5
export const AGE_BUCKETS = 7

/** Release year by game key, as the app keeps it (`game_release`, then the years the player's groups looked up); no year is 0 or absent. */
export type ReleaseYears = Record<string, number>

/** A game with the year it came out and the year it got to 100 %. */
export type AgedGame = { game: PerfectGame; release: number; finish: number }

/** How old each game was when it got to 100 %, in steps of five years, with the middle age and each step's games; only for games with a known release year. */
export function agesOf(dated: DatedGame[], years: ReleaseYears | null): { counts: number[]; games: AgedGame[][]; median: number | null; of: number; count: number } {
  const counts = new Array(AGE_BUCKETS).fill(0)
  const games: AgedGame[][] = Array.from({ length: AGE_BUCKETS }, () => [])
  const ages = dated
    .flatMap(({ game, day }) => {
      const release = years?.[game.key] ?? 0
      return release > 0 ? [{ game, release, finish: +day.slice(0, 4), age: Math.max(0, +day.slice(0, 4) - release) }] : []
    })
    .sort((a, b) => a.age - b.age)
  for (const { age, ...aged } of ages) {
    const bucket = Math.min(Math.floor(age / AGE_STEP), AGE_BUCKETS - 1)
    counts[bucket]++
    games[bucket].push(aged)
  }
  return { counts, games, median: ages.length ? median(ages.map((a) => a.age)) : null, of: ages.length, count: dated.length }
}
