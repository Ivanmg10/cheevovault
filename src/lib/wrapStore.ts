import pool from '@/lib/db'
import type { GameSource } from '@/types/game'
import { queryRows } from '@/lib/queryRows'
import { compareAll } from '@/utils/wrapComparisons'
import { WRAP_VERSION, type WrapComparisons, type WrapFigures, type WrapSnapshot } from '@/types/wrap'
import type { WrapPass } from '@/utils/wrapWindow'

/** Rows updated per statement by the comparisons step. */
const CHUNK = 500

/**
 * Keeps a player's snapshot of a year (migrations/051). A real one (pass 1 or 2) replaces a preview (pass 0) and
 * resets `story_seen_at`, so the real story shows once; one already seen by the player is never replaced: what they
 * saw stays what they have. A preview replaces only another preview, never a real snapshot. True when a row was written.
 */
export async function saveWrapSnapshot(userId: number, snapshot: WrapSnapshot): Promise<boolean> {
  const replaceable = snapshot.pass === 0
    ? `(wrap_snapshots.data->>'pass')::int = 0`
    : `(wrap_snapshots.story_seen_at IS NULL OR (wrap_snapshots.data->>'pass')::int = 0)`
  const { rowCount } = await pool.query(
    `INSERT INTO wrap_snapshots (user_id, year, data, built_at) VALUES ($1, $2, $3, now())
     ON CONFLICT (user_id, year) DO UPDATE SET data = EXCLUDED.data, built_at = now(),
       story_seen_at = CASE WHEN (wrap_snapshots.data->>'pass')::int = 0 THEN NULL ELSE wrap_snapshots.story_seen_at END
       WHERE ${replaceable}`,
    [userId, snapshot.year, JSON.stringify(snapshot)],
  )
  return (rowCount ?? 0) > 0
}

/**
 * The next player whose snapshot of `year` is not current for `pass`: none yet, an older shape, or (pass 2 only)
 * one built by pass 1 whose story has not been seen. A preview (pass 0) is never current: both passes rebuild it. Only players with something linked (Xbox counts for admins).
 * `tried` are the ones this run already attempted, so a player that fails does not hold up the rest.
 */
export async function nextWrapPlayer(year: number, pass: WrapPass, tried: number[]): Promise<number | null> {
  const [row] = await queryRows<{ id: number }>(
    `SELECT u.id FROM users u
      WHERE ((u.rausername IS NOT NULL AND u.raid IS NOT NULL) OR u.steamid IS NOT NULL OR u.psnaccountid IS NOT NULL
             OR (u.xboxxuid IS NOT NULL AND u.admin))
        AND NOT (u.id = ANY($4::int[]))
        AND NOT EXISTS (
          SELECT 1 FROM wrap_snapshots w
           WHERE w.user_id = u.id AND w.year = $1 AND (w.data->>'version')::int = $2
             AND (w.data->>'pass')::int >= 1
             AND (w.story_seen_at IS NOT NULL OR (w.data->>'pass')::int >= $3))
      ORDER BY u.id LIMIT 1`,
    [year, WRAP_VERSION, pass, tried],
  )
  return row?.id ?? null
}

/**
 * The comparisons step: every current snapshot of the year ranked against the others on its UTC figures
 * (`compareAll`), written into each snapshot's `comparisons`. Returns how many snapshots it covered.
 */
export async function writeComparisons(year: number): Promise<number> {
  const rows = await queryRows<{ user_id: number; figures: WrapFigures }>(
    `SELECT user_id, data->'figures' AS figures FROM wrap_snapshots WHERE year = $1 AND (data->>'version')::int = $2`,
    [year, WRAP_VERSION],
  )
  const compared = compareAll(new Map(rows.map((r) => [r.user_id, r.figures])))
  const entries = [...compared].map(([user_id, comparisons]) => ({ user_id, comparisons: comparisons as WrapComparisons }))
  for (let i = 0; i < entries.length; i += CHUNK) {
    await pool.query(
      `UPDATE wrap_snapshots w SET data = jsonb_set(w.data, '{comparisons}', c.comparisons)
         FROM jsonb_to_recordset($2::jsonb) AS c(user_id int, comparisons jsonb)
        WHERE w.user_id = c.user_id AND w.year = $1`,
      [year, JSON.stringify(entries.slice(i, i + CHUNK))],
    )
  }
  return entries.length
}

export type StoredWrap = { data: WrapSnapshot; storySeenAt: string | null }

/**
 * A player's own snapshot of `year`, with when they saw the story. Null when there is none yet, or when it is an
 * older shape than this code reads: the page treats it as not ready, and the job rebuilds it.
 */
export async function readWrapSnapshot(userId: number, year: number): Promise<StoredWrap | null> {
  const [row] = await queryRows<{ data: WrapSnapshot; story_seen_at: Date | string | null }>(
    `SELECT data, story_seen_at FROM wrap_snapshots WHERE user_id = $1 AND year = $2`,
    [userId, year],
  )
  if (!row || row.data?.version !== WRAP_VERSION) return null
  return { data: row.data, storySeenAt: row.story_seen_at ? new Date(row.story_seen_at).toISOString() : null }
}

/**
 * The player saw (or skipped) the story of `year`: sets `story_seen_at` only while it is still NULL, so the first time
 * is the one kept and asking again changes nothing. `none` is "no row to mark" (a wrap that was never built), `already`
 * a story that had been seen.
 */
export async function markWrapStorySeen(userId: number, year: number): Promise<'marked' | 'already' | 'none'> {
  const { rowCount } = await pool.query(
    `UPDATE wrap_snapshots SET story_seen_at = now() WHERE user_id = $1 AND year = $2 AND story_seen_at IS NULL`,
    [userId, year],
  )
  if ((rowCount ?? 0) > 0) return 'marked'
  const [row] = await queryRows<{ one: number }>(`SELECT 1 AS one FROM wrap_snapshots WHERE user_id = $1 AND year = $2`, [userId, year])
  return row ? 'already' : 'none'
}

/** What the way in shows of a wrap: the three figures of the banner and up to five covers (the year's biggest games). */
export type WrapEntryFigures = {
  achievements: number
  games: number
  finished: number
  covers: { source: GameSource; id: number; console: string | null; art: string | null }[]
}

export type WrapStatus = { seen: boolean; figures: WrapEntryFigures }

/** A game of the year needs this many unlocks to be one of the banner's covers (or to be finished at 100 %). */
export const BANNER_MIN_UNLOCKS = 25
/** How many covers the banner is handed: every game that qualifies, up to this many, so its wall barely repeats one. */
export const BANNER_COVERS = 60
/** A snapshot game's (or finished game's) cover reference, as the banner takes it. */
const COVER_OF = (g: string) => `jsonb_build_object('source', ${g}->'source', 'id', ${g}->'id', 'console', ${g}->'console', 'art', ${g}->'art')`

/**
 * The light read behind the top bar's seal and the home's banner: only whether the player saw the story and the few figures
 * the banner says, taken out of the snapshot's JSON in SQL (its counts, and the five games with the most unlocks), never the
 * snapshot itself. Null when there is none, or one of an older shape (the same "not ready" as `readWrapSnapshot`).
 */
export async function readWrapStatus(userId: number, year: number): Promise<WrapStatus | null> {
  const [row] = await queryRows<{
    story_seen_at: Date | string | null
    achievements: number
    games: number | null
    finished: number
    covers: WrapEntryFigures['covers']
  }>(
    `SELECT w.story_seen_at,
            jsonb_array_length(w.data->'unlocks') AS achievements,
            (w.data->>'gamesPlayed')::int AS games,
            jsonb_array_length(w.data->'completed') AS finished,
            COALESCE((
              -- The banner's covers: a fresh handful each read from the games of the year with BANNER_MIN_UNLOCKS or more,
              -- and every game finished at 100 % (not only the busiest, which are nearly always RA's).
              SELECT jsonb_agg(p.c) FROM (
                SELECT d.c FROM (
                  SELECT DISTINCT ON (x.k) x.c FROM (
                    SELECT (g->>'source') || ':' || (g->>'id') AS k, ${COVER_OF('g')} AS c
                      FROM jsonb_array_elements(w.data->'games') AS e(g) WHERE (g->>'unlocks')::int >= $4
                    UNION ALL
                    SELECT (f->>'source') || ':' || (f->>'id'), ${COVER_OF('f')}
                      FROM jsonb_array_elements(w.data->'completed') AS e(f)
                  ) x ORDER BY x.k
                ) d ORDER BY random() LIMIT $5
              ) p
            ), (
              -- Nothing that qualifies (a short year): the five with the most unlocks.
              SELECT jsonb_agg(${COVER_OF('t.g')} ORDER BY (t.g->>'unlocks')::int DESC)
                FROM (SELECT e.g FROM jsonb_array_elements(w.data->'games') AS e(g) ORDER BY (e.g->>'unlocks')::int DESC LIMIT 5) t
            ), '[]'::jsonb) AS covers
       FROM wrap_snapshots w
      WHERE w.user_id = $1 AND w.year = $2 AND (w.data->>'version')::int = $3`,
    [userId, year, WRAP_VERSION, BANNER_MIN_UNLOCKS, BANNER_COVERS],
  )
  if (!row) return null
  return {
    seen: row.story_seen_at !== null,
    figures: { achievements: row.achievements, games: row.games ?? 0, finished: row.finished, covers: row.covers },
  }
}
