import { queryRows } from '@/lib/queryRows'
import { notHidden } from '@/lib/gameVisibility'
import { psnVerifiedFor } from '@/lib/vaultGate'

export type BestPeriod = { start: string; points: number }
/** The points of the last periods, oldest first, the current one last: 30 days, 16 weeks and 12 months. */
export type RecentPoints = { day: number[]; week: number[]; month: number[] }
export type SourceBest = { day: BestPeriod | null; week: BestPeriod | null; month: BestPeriod | null; recent: RecentPoints }
export type BestPeriods = Partial<Record<'ra' | 'steam' | 'psn' | 'xbox', SourceBest>>

type Source = keyof BestPeriods
type Row = { source: Source; start: string; points: number }
type Kind = keyof RecentPoints

export const RECENT_COUNT: Record<Kind, number> = { day: 30, week: 16, month: 12 }

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** The starts of the last `RECENT_COUNT[kind]` UTC periods, oldest first, the current one last. */
export function recentStarts(kind: Kind, now = Date.now()): string[] {
  const d = new Date(now)
  const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]
  const n = RECENT_COUNT[kind]
  return Array.from({ length: n }, (_, i) => {
    const back = n - 1 - i
    if (kind === 'month') return iso(Date.UTC(y, m - back, 1))
    if (kind === 'week') return iso(Date.UTC(y, m, day - ((d.getUTCDay() + 6) % 7) - 7 * back))
    return iso(Date.UTC(y, m, day - back))
  })
}

/**
 * The viewer's best day, week and month per platform over the whole history, in Vault Points (the same numbers
 * as the rankings: UTC days, Monday-UTC weeks), so what the main page calls "best" is what scored. On a tie the
 * most recent wins. A source with nothing scored is absent, and so is an unverified PSN (the gate). Xbox only
 * when `xbox`. `recent` holds the last periods of each kind, so the card can draw the record against them.
 * Database only, never a platform.
 */
export async function loadBestPeriods(userId: number, xbox: boolean, now = Date.now()): Promise<BestPeriods> {
  const starts = { day: recentStarts('day', now), week: recentStarts('week', now), month: recentStarts('month', now) }
  const dayFrom = Date.parse(`${starts.day[0]}T00:00:00Z`) / 1000
  const [periods, days, recentPeriods, recentDays] = await Promise.all([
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
    queryRows<Row & { kind: 'w' | 'm' }>(
      `SELECT source, kind, to_char(start, 'YYYY-MM-DD') AS start, points
       FROM score_periods
       WHERE user_id = $1 AND ($2::boolean OR source <> 'xbox') AND ${psnVerifiedFor('source', 'user_id')} AND points > 0
         AND start >= CASE kind WHEN 'w' THEN $3::date ELSE $4::date END`,
      [userId, xbox, starts.week[0], starts.month[0]],
    ),
    queryRows<Row>(
      `SELECT g.source, to_char(to_timestamp((x->>0)::bigint) AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS start,
              ROUND(SUM((x->>1)::numeric * g.stack_factor::numeric))::int AS points
       FROM score_games g, jsonb_array_elements(g.unlocks) x
       WHERE g.user_id = $1 AND g.flag IS DISTINCT FROM 'suspect' AND ($2::boolean OR g.source <> 'xbox')
         AND ${notHidden('g')} AND ${psnVerifiedFor('g.source', 'g.user_id')}
         AND (x->>0)::bigint >= $3
       GROUP BY g.source, start`,
      [userId, xbox, dayFrom],
    ),
  ])

  const out: BestPeriods = {}
  const zeros = (kind: Kind) => Array<number>(RECENT_COUNT[kind]).fill(0)
  const of = (source: Source): SourceBest =>
    (out[source] ??= { day: null, week: null, month: null, recent: { day: zeros('day'), week: zeros('week'), month: zeros('month') } })
  const put = (source: Source, kind: Kind, start: string, points: number) => {
    const i = starts[kind].indexOf(start)
    if (i >= 0) of(source).recent[kind][i] = points
  }
  for (const r of periods) of(r.source)[r.kind === 'w' ? 'week' : 'month'] = { start: r.start, points: r.points }
  for (const r of days) of(r.source).day = { start: r.start, points: r.points }
  for (const r of recentPeriods) put(r.source, r.kind === 'w' ? 'week' : 'month', r.start, r.points)
  for (const r of recentDays) put(r.source, 'day', r.start, r.points)
  return out
}
