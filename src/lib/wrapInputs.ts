import { queryRows } from '@/lib/queryRows'
import { loadPlaytimeRows, type PlaytimeSource } from '@/lib/playtimeDays'
import { psnVerifiedFor } from '@/lib/vaultGate'
import { notHidden } from '@/lib/gameVisibility'
import { hiddenGameKeys } from '@/lib/publicUser'
import { utcDay } from '@/utils/dates'
import { gameKey } from '@/utils/gameRef'
import { minutesInRange, type PlaytimeRow } from '@/utils/playtime'
import { hiddenConsolesFrom } from '@/utils/vaultScoreInputs'
import type { Hidden } from '@/utils/wrapAssemble'
import type { PeriodRow } from '@/utils/wrapPoints'
import type { SteamScoreGame } from '@/lib/wrapSteam'
import type { GameSource } from '@/types/game'

export type WrapUser = {
  id: number
  rausername: string | null
  raid: string | null
  steamid: string | null
  psnaccountid: string | null
  xboxxuid: string | null
  admin: boolean
  psnVerified: boolean
  preferences: Record<string, unknown> | null
}

export async function loadWrapUser(userId: number): Promise<WrapUser | null> {
  const [row] = await queryRows<Omit<WrapUser, 'admin'> & { admin: boolean | null }>(
    `SELECT id, rausername, raid, steamid, psnaccountid, xboxxuid, admin, preferences,
            (psn_verified_at IS NOT NULL) AS "psnVerified"
       FROM users WHERE id = $1`,
    [userId],
  )
  return row ? { ...row, admin: row.admin === true } : null
}

/** The hidden games and the unticked consoles, as the listings read them. */
export async function loadHidden(user: WrapUser): Promise<Hidden> {
  const games = new Set(await hiddenGameKeys(user.id))
  const consoles = Object.fromEntries((['ra', 'psn', 'xbox'] as const).map((s) => [s, hiddenConsolesFrom(user.preferences, s)]))
  return { games, consoles }
}

export type ScoreRead = {
  /** Steam's games with their names and state. */
  steam: SteamScoreGame[]
  /** Every game the score holds, and those with an unlock before `from` (unix seconds). */
  known: Set<string>
  before: Set<string>
}

type ScoreRow = { source: GameSource; game_id: number; title: string; total: number; completed: boolean; unlocks: [number, number][] | null }

/** What the score (`score_games`) knows of the player's games, hidden ones left out: names, finished or not, and when each was first played. */
export async function loadScore(userId: number, from: number): Promise<ScoreRead> {
  const rows = await queryRows<ScoreRow>(
    `SELECT g.source, g.game_id::float8 AS game_id, g.title, g.total, g.completed, g.unlocks FROM score_games g
      WHERE g.user_id = $1 AND ${notHidden('g')}`,
    [userId],
  )
  const keyOf = (r: ScoreRow) => gameKey(r.source, r.game_id)
  return {
    steam: rows.filter((r) => r.source === 'steam').map((r) => ({ id: r.game_id, title: r.title, total: r.total, completed: r.completed })),
    known: new Set(rows.map(keyOf)),
    before: new Set(rows.filter((r) => (r.unlocks ?? []).some(([t]) => t < from)).map(keyOf)),
  }
}

export type Hours = { minutes: Map<string, number>; since: string | null; rows: Map<PlaytimeSource, PlaytimeRow[]> }

/** The hours kept per game and day (`playtime_days`); when the table cannot be read the wrap has no hours (logged), never no wrap. */
export async function loadHours(userId: number, year: number, cut: number): Promise<Hours> {
  const toDay = utcDay(cut * 1000 - 1)
  const rows = new Map<PlaytimeSource, PlaytimeRow[]>()
  try {
    for (const source of ['steam', 'psn', 'ra'] as const) rows.set(source, await loadPlaytimeRows(userId, source, toDay))
  } catch (err) {
    console.error('[wrap] hours', userId, err)
    return { minutes: new Map(), since: null, rows: new Map() }
  }
  const days = [...rows.values()].flat().map((r) => r.day).sort()
  return { minutes: minutesInRange(rows.get('steam') ?? [], `${year}-01-01`, toDay), since: days[0] ?? null, rows }
}

/** RA's minutes per game of the year, keyed `ra:<id>` as the wrap's games are (the hours come from `UserTotalPlaytime`, #227). */
export function raMinutes(hours: Hours, year: number, toDay: string): Map<string, number> {
  const played = minutesInRange(hours.rows.get('ra') ?? [], `${year}-01-01`, toDay)
  return new Map([...played].map(([id, m]) => [gameKey('ra', Number(id)), m]))
}

/** A PSN trophy set's minutes: its played titles' minutes added (`playedAs` keys in `playtime_days`). */
export function psnMinutes(hours: Hours, year: number, toDay: string, playedAs: ReadonlyMap<string, string[]>): Map<string, number> {
  const played = minutesInRange(hours.rows.get('psn') ?? [], `${year}-01-01`, toDay)
  const out = new Map<string, number>()
  for (const [key, titles] of playedAs) {
    const sum = titles.reduce((n, t) => n + (played.get(t) ?? 0), 0)
    if (sum > 0) out.set(key, sum)
  }
  return out
}

/** The year's Vault Points by month: only what the rankings count (`vaultGate`), and Xbox only for an admin. */
export async function loadPeriods(userId: number, year: number, admin: boolean): Promise<PeriodRow[]> {
  return queryRows<PeriodRow>(
    `SELECT source, to_char(start, 'YYYY-MM-DD') AS start, points FROM score_periods
      WHERE user_id = $1 AND kind = 'm' AND start >= $2::date AND start < $3::date
        AND (source <> 'xbox' OR $4) AND ${psnVerifiedFor('source', 'user_id')}`,
    [userId, `${year}-01-01`, `${year + 1}-01-01`, admin],
  )
}
