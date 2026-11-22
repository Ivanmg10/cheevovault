import pool from '@/lib/db'
import { queryRows } from '@/lib/queryRows'
import { notHidden } from '@/lib/gameVisibility'
import { getAppDetails } from '@/lib/steamClient'
import { parseReleaseYear } from '@/utils/utils'
import type { SteamAppDetailsResponse } from '@/types/steam'
import type { GameSource } from '@/types/game'

/**
 * A game's release year, kept once for everyone in `game_release` (migrations/053; the same for every player, no
 * user data). It is filled from reads that already happen (RA's `Released` in the score refresh, IGDB for PS3 and
 * Vita in the PSN enrichment, IGDB's date on an Xbox game's page) plus Steam's store, a few games per score pass.
 * A NULL year is "checked, unknown". The collection page's age chart reads it (collectionFacts.ts).
 */

/** Steam store lookups per score pass: the store is rate limited harder than the Web API (docs/platforms/steam.md). */
export const STEAM_LOOKUPS_PER_PASS = 10
/** A game the store gave no date for is asked again after this long (it may have been released since). */
export const UNKNOWN_RECHECK_DAYS = 90

export type ReleaseRow = { gameId: number; year: number | null }

/**
 * Keeps what a read found, best effort (a failure is logged and never reaches the read it rides on). A known year
 * is never replaced by "unknown", only by another year.
 */
export async function recordReleases(source: GameSource, rows: ReleaseRow[]): Promise<void> {
  const byGame = new Map(rows.filter((r) => Number.isInteger(r.gameId)).map((r) => [r.gameId, r.year]))
  if (byGame.size === 0) return
  try {
    await pool.query(
      `INSERT INTO game_release (source, game_id, year, checked_at)
       SELECT $1, t.game_id, t.year, now() FROM unnest($2::bigint[], $3::smallint[]) AS t(game_id, year)
       ON CONFLICT (source, game_id) DO UPDATE SET year = COALESCE(EXCLUDED.year, game_release.year), checked_at = now()`,
      [source, [...byGame.keys()], [...byGame.values()]],
    )
  } catch (err) {
    console.error('[gameRelease] record', source, err)
  }
}

/** The year Steam's store gives a game, null when it has none ("Coming soon", a delisted app). Throws when it cannot be read, so nothing is kept. */
export async function steamStoreYear(appId: number): Promise<number | null> {
  const answer = (await getAppDetails(appId, 'english', 'release_date')) as SteamAppDetailsResponse | null
  const entry = answer?.[String(appId)]
  if (!entry) throw new Error('Steam store answered without the app')
  return entry.success ? parseReleaseYear(entry.data?.release_date?.date) : null
}

/** The player's Steam games with earned achievements and no year kept (or none known for 90 days), finished ones first. */
async function pendingSteamGames(userId: number, limit: number): Promise<number[]> {
  const rows = await queryRows<{ game_id: string }>(
    `SELECT g.game_id FROM score_games g
       LEFT JOIN game_release r ON r.source = 'steam' AND r.game_id = g.game_id
      WHERE g.user_id = $1 AND g.source = 'steam' AND g.earned > 0 AND NOT g.provisional
        AND ${notHidden('g')}
        AND (r.game_id IS NULL OR (r.year IS NULL AND r.checked_at < now() - make_interval(days => $3)))
      ORDER BY g.completed DESC, g.points DESC
      LIMIT $2`,
    [userId, limit, UNKNOWN_RECHECK_DAYS],
  )
  return rows.map((r) => Number(r.game_id))
}

/**
 * The bounded Steam step of a score pass: the store's year for up to STEAM_LOOKUPS_PER_PASS of the player's games
 * that have none yet, one at a time, until `deadline`. A failure leaves no row (asked again next pass); a 429 ends
 * the step. Never throws. Returns how many games it asked about.
 */
export async function recordSteamReleases(userId: number, deadline: number, limit = STEAM_LOOKUPS_PER_PASS): Promise<number> {
  try {
    const found: ReleaseRow[] = []
    let asked = 0
    for (const gameId of await pendingSteamGames(userId, limit)) {
      if (Date.now() >= deadline) break
      asked++
      try {
        found.push({ gameId, year: await steamStoreYear(gameId) })
      } catch (err) {
        console.error('[gameRelease] steam store', gameId, err)
        if ((err as { status?: number })?.status === 429) break
      }
    }
    await recordReleases('steam', found)
    return asked
  } catch (err) {
    console.error('[gameRelease] steam step', userId, err)
    return 0
  }
}
