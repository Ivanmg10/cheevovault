import { queryRows } from '@/lib/queryRows'
import { notHidden } from '@/lib/gameVisibility'
import { psnVerifiedFor } from '@/lib/vaultGate'

export type BestPeriod = { start: string; points: number }
export type SourceBest = { day: BestPeriod | null; week: BestPeriod | null; month: BestPeriod | null }
export type BestPeriods = Partial<Record<'ra' | 'steam' | 'psn' | 'xbox', SourceBest>>

type Source = keyof BestPeriods
type Row = { source: Source; start: string; points: number }

/**
 * The viewer's best day, week and month per platform over the whole history, in Vault Points (the same numbers
 * as the rankings: UTC days, Monday-UTC weeks), so what the main page calls "best" is what scored. On a tie the
 * most recent wins. A source with nothing scored is absent, and so is an unverified PSN (the gate). Xbox only
 * when `xbox`. Database only, never a platform.
 */
export async function loadBestPeriods(userId: number, xbox: boolean): Promise<BestPeriods> {
  const [periods, days] = await Promise.all([
    queryRows<Row & { kind: 'w' | 'm' }>(
      `SELECT DISTINCT ON (source, kind) source, kind, to_char(start, 'YYYY-MM-DD') AS start, points
       FROM score_periods
       WHERE user_id = $1 AND ($2::boolean OR source <> 'xbox') AND ${psnVerifiedFor('source', 'user_id')} AND points > 0
       ORDER BY source, kind, points DESC, start DESC`,
      [userId, xbox],
    ),
    queryRows<Row>(
      `SELECT DISTINCT ON (source) source, start, points FROM (
         SELECT g.source, to_char(to_timestamp((x->>0)::bigint) AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS start,
                ROUND(SUM((x->>1)::numeric * g.stack_factor::numeric))::int AS points
         FROM score_games g, jsonb_array_elements(g.unlocks) x
         WHERE g.user_id = $1 AND g.flag IS DISTINCT FROM 'suspect' AND ($2::boolean OR g.source <> 'xbox')
           AND ${notHidden('g')} AND ${psnVerifiedFor('g.source', 'g.user_id')}
           AND (x->>0)::bigint > 0
         GROUP BY g.source, start
       ) d
       ORDER BY source, points DESC, start DESC`,
      [userId, xbox],
    ),
  ])

  const out: BestPeriods = {}
  const of = (source: Source): SourceBest => (out[source] ??= { day: null, week: null, month: null })
  for (const r of periods) of(r.source)[r.kind === 'w' ? 'week' : 'month'] = { start: r.start, points: r.points }
  for (const r of days) of(r.source).day = { start: r.start, points: r.points }
  return out
}
