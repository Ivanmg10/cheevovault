import pool from '@/lib/db'
import { utcDay } from '@/utils/dates'
import type { PlaytimeRow } from '@/utils/playtime'

export type PlaytimeSource = 'steam' | 'psn' | 'ra'
export type PlaytimeTotal = { gameKey: string; minutes: number }

/** What one person keeps per platform: the oldest days beyond it are dropped (a daily player writes about a thousand a year). */
export const MAX_ROWS = 20_000

/**
 * The totals worth a row: a game with none yet (its first row is the baseline, so hours before tracking are never
 * attributed to a day) or whose total rose. Fewer minutes (a refund, a family share) write nothing.
 */
export function playtimeRises(latest: Map<string, number>, totals: PlaytimeTotal[]): PlaytimeTotal[] {
  const best = new Map<string, number>()
  for (const t of totals) {
    if (Number.isFinite(t.minutes) && t.minutes >= 0) best.set(t.gameKey, Math.max(best.get(t.gameKey) ?? 0, Math.floor(t.minutes)))
  }
  return [...best].filter(([key, minutes]) => !latest.has(key) || minutes > latest.get(key)!).map(([gameKey, minutes]) => ({ gameKey, minutes }))
}

/**
 * Writes today's row for each game whose total rose since the last one kept. Best effort: a failure is logged and
 * never reaches the read it rides on.
 */
export async function recordPlaytime(userId: number | string, source: PlaytimeSource, totals: PlaytimeTotal[], now = Date.now()): Promise<void> {
  if (totals.length === 0) return
  try {
    const { rows } = await pool.query(
      `SELECT DISTINCT ON (game_key) game_key, minutes FROM playtime_days
        WHERE user_id = $1 AND source = $2 ORDER BY game_key, day DESC`,
      [userId, source],
    )
    const latest = new Map<string, number>(rows.map((r: { game_key: string; minutes: number }) => [r.game_key, r.minutes]))
    const rises = playtimeRises(latest, totals)
    if (rises.length === 0) return
    await pool.query(
      `INSERT INTO playtime_days (user_id, source, game_key, day, minutes)
       SELECT $1, $2, game_key, $3::date, minutes FROM unnest($4::text[], $5::int[]) AS t(game_key, minutes)
       ON CONFLICT (user_id, source, game_key, day) DO UPDATE SET minutes = EXCLUDED.minutes`,
      [userId, source, utcDay(now), rises.map((r) => r.gameKey), rises.map((r) => r.minutes)],
    )
    await pool.query(
      `DELETE FROM playtime_days WHERE ctid IN (
         SELECT ctid FROM playtime_days WHERE user_id = $1 AND source = $2 ORDER BY day DESC OFFSET $3)`,
      [userId, source, MAX_ROWS],
    )
  } catch (err) {
    console.error('[playtimeDays] record', source, err)
  }
}

/** Drops a person's rows of one platform, when they unlink it. Best effort, like the other housekeeping. */
export async function forgetPlaytime(userId: number | string, source: PlaytimeSource): Promise<void> {
  try {
    await pool.query('DELETE FROM playtime_days WHERE user_id = $1 AND source = $2', [userId, source])
  } catch (err) {
    console.error('[playtimeDays] forget', source, err)
  }
}

/** A person's rows of one platform up to a day (inclusive), for `minutesInRange`. Throws when the table cannot be read. */
export async function loadPlaytimeRows(userId: number | string, source: PlaytimeSource, toDay: string): Promise<PlaytimeRow[]> {
  const { rows } = await pool.query(
    `SELECT game_key, to_char(day, 'YYYY-MM-DD') AS day, minutes FROM playtime_days
      WHERE user_id = $1 AND source = $2 AND day <= $3::date ORDER BY game_key, day`,
    [userId, source, toDay],
  )
  return rows.map((r: { game_key: string; day: string; minutes: number }) => ({ gameKey: r.game_key, day: r.day, minutes: r.minutes }))
}

/**
 * The rows of a window ('YYYY-MM-DD', both inclusive) plus, per game, its last row before it: the baseline
 * `minutesInRange` subtracts. Throws when the table cannot be read.
 */
export async function loadPlaytimeWindow(userId: number | string, source: PlaytimeSource, fromDay: string, toDay: string): Promise<PlaytimeRow[]> {
  const { rows } = await pool.query(
    `SELECT game_key, to_char(day, 'YYYY-MM-DD') AS day, minutes FROM playtime_days
      WHERE user_id = $1 AND source = $2 AND day <= $4::date
        AND (day >= $3::date
             OR day = (SELECT max(p.day) FROM playtime_days p
                        WHERE p.user_id = $1 AND p.source = $2 AND p.game_key = playtime_days.game_key AND p.day < $3::date))
      ORDER BY game_key, day`,
    [userId, source, fromDay, toDay],
  )
  return rows.map((r: { game_key: string; day: string; minutes: number }) => ({ gameKey: r.game_key, day: r.day, minutes: r.minutes }))
}

/** The latest total kept for each game of one platform, and their sum. */
export type KnownPlaytime = { total: number; games: Record<string, number> }

/** What is known of a person's hours on one platform (the latest row of each game), database only. Throws when the table cannot be read. */
export async function loadKnownPlaytime(userId: number | string, source: PlaytimeSource): Promise<KnownPlaytime> {
  const { rows } = await pool.query(
    `SELECT DISTINCT ON (game_key) game_key, minutes FROM playtime_days
      WHERE user_id = $1 AND source = $2 ORDER BY game_key, day DESC`,
    [userId, source],
  )
  const games: Record<string, number> = {}
  let total = 0
  for (const r of rows as { game_key: string; minutes: number }[]) {
    games[r.game_key] = r.minutes
    total += r.minutes
  }
  return { total, games }
}
