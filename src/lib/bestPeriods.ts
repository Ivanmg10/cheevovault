import { queryRows } from '@/lib/queryRows'
import { notHidden } from '@/lib/gameVisibility'
import { psnVerifiedFor } from '@/lib/vaultGate'
import { recentStarts, type PeriodKind } from '@/utils/periodRange'

export type BestPeriod = { start: string; points: number }
/** The points of the last periods, oldest first, the current one last: 30 days, 16 weeks and 12 months. */
export type RecentPoints = Record<PeriodKind, number[]>
export type BestPeriods = { day: BestPeriod | null; week: BestPeriod | null; month: BestPeriod | null; recent: RecentPoints }

type Row = { kind: PeriodKind; start: string; points: number }

/**
 * The viewer's best day, week and month over the whole history, in Vault Points of every platform added up (the
 * rankings' own numbers: UTC days, Monday-UTC weeks), so what the main page calls "best" is what scored. On a tie the
 * most recent wins; a kind with nothing scored is null. An unverified PSN adds nothing (the gate), Xbox only when
 * `xbox`. `recent` holds the last periods of each kind, so the card can draw the record against them.
 * Database only, never a platform.
 */
export async function loadBestPeriods(userId: number, xbox: boolean, now = Date.now()): Promise<BestPeriods> {
  const [periods, days] = await Promise.all([
    queryRows<Row>(
      `SELECT CASE kind WHEN 'w' THEN 'week' ELSE 'month' END AS kind, to_char(start, 'YYYY-MM-DD') AS start, SUM(points)::int AS points
       FROM score_periods
       WHERE user_id = $1 AND ($2::boolean OR source <> 'xbox') AND ${psnVerifiedFor('source', 'user_id')} AND points > 0
       GROUP BY kind, start`,
      [userId, xbox],
    ),
    queryRows<Row>(
      `SELECT 'day' AS kind, to_char(to_timestamp((x->>0)::bigint) AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS start,
              ROUND(SUM((x->>1)::numeric * g.stack_factor::numeric))::int AS points
       FROM score_games g, jsonb_array_elements(g.unlocks) x
       WHERE g.user_id = $1 AND g.flag IS DISTINCT FROM 'suspect' AND ($2::boolean OR g.source <> 'xbox')
         AND ${notHidden('g')} AND ${psnVerifiedFor('g.source', 'g.user_id')}
         AND (x->>0)::bigint > 0
       GROUP BY start`,
      [userId, xbox],
    ),
  ])

  const out: BestPeriods = { day: null, week: null, month: null, recent: { day: [], week: [], month: [] } }
  const kinds: PeriodKind[] = ['day', 'week', 'month']
  const index = Object.fromEntries(kinds.map((k) => [k, new Map(recentStarts(k, now).map((s, i) => [s, i]))])) as Record<PeriodKind, Map<string, number>>
  for (const k of kinds) out.recent[k] = Array<number>(index[k].size).fill(0)
  for (const r of [...periods, ...days]) {
    if (r.points <= 0) continue
    const best = out[r.kind]
    if (!best || r.points > best.points || (r.points === best.points && r.start > best.start)) out[r.kind] = { start: r.start, points: r.points }
    const i = index[r.kind].get(r.start)
    if (i !== undefined) out.recent[r.kind][i] = r.points
  }
  return out
}
