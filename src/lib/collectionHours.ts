import { queryRows } from '@/lib/queryRows'
import { notHidden } from '@/lib/gameVisibility'
import type { HourRows } from '@/utils/collectionCharts'

/**
 * The hours kept per day (`playtime_days`, migration 050 and 052) of the games the collection page can show, so it can
 * say how long each took to reach 100 %: `{ 'steam:620': [['2026-11-21', 600], ['2026-11-25', 780]] }`, the oldest day
 * first, as the rows are (a game's first row is its baseline). Database only, the player's own rows, never a platform.
 * - Steam and RetroAchievements rows are only those of a finished, not hidden game (`score_games`). A PlayStation row is
 *   per played title (`CUSA…`), not per trophy set, so it cannot be tied to a game here: all of them go, and the page
 *   reads the ones its finished games name (`playedAs`).
 * - Bounded by the table's own cap (20,000 rows per person and platform, `MAX_ROWS`), and in practice by the games finished.
 */
export async function loadCollectionHours(userId: number): Promise<HourRows> {
  const rows = await queryRows<{ source: string; game_key: string; day: string; minutes: number }>(
    `SELECT p.source, p.game_key, to_char(p.day, 'YYYY-MM-DD') AS day, p.minutes
       FROM playtime_days p
      WHERE p.user_id = $1
        AND (p.source = 'psn' OR EXISTS (
              SELECT 1 FROM score_games g
               WHERE g.user_id = p.user_id AND g.source = p.source AND g.game_id::text = p.game_key
                 AND g.total > 0 AND g.earned >= g.total AND ${notHidden('g')}))
      ORDER BY p.source, p.game_key, p.day`,
    [userId],
  )
  const hours: HourRows = {}
  for (const r of rows) (hours[`${r.source}:${r.game_key}`] ??= []).push([r.day, r.minutes])
  return hours
}
