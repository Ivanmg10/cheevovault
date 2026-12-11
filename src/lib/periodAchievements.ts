import { withCache } from '@/lib/raCache'
import { getAchievementsEarnedBetween } from '@/lib/raClient'
import { queryRows } from '@/lib/queryRows'
import { loadPsnEarnedSince } from '@/lib/psnStore'
import { describe } from '@/lib/steamRecentAchievements'
import type { SteamAuth } from '@/lib/steamProgress'
import { isClosedPeriod, periodRange, type PeriodKind } from '@/utils/periodRange'
import { parseUnlockTime } from '@/utils/dates'
import { toRecentAchievement } from '@/utils/steamMappers'
import { psnToRecentAchievement } from '@/utils/psnMappers'
import type { RecentAchievement } from '@/types/types'

/** A period that has ended cannot gain achievements: RA's answer for it is kept a month. */
const TTL_CLOSED = 30 * 86_400_000
const TTL_OPEN = 15 * 60_000

const oldestFirst = (list: RecentAchievement[]) => list.sort((a, b) => parseUnlockTime(a.Date) - parseUnlockTime(b.Date))

function rangeOf(kind: PeriodKind, start: string) {
  const range = periodRange(kind, start)
  if (!range) throw new Error(`bad period ${kind} ${start}`)
  return range
}

/** The viewer's RA achievements of a UTC period, oldest first. The answer is stored per period, so a second click does not call RA. */
export async function loadRaPeriod(id: string, rausername: string, raKey: string, kind: PeriodKind, start: string): Promise<RecentAchievement[]> {
  const { from, to } = rangeOf(kind, start)
  const list = (await withCache(
    `periodAchievements_v1:${id}:${from}:${to}`,
    isClosedPeriod(kind, start) ? TTL_CLOSED : TTL_OPEN,
    () => getAchievementsEarnedBetween(rausername, raKey, from, to),
    (d) => Array.isArray(d),
  )) as RecentAchievement[]
  return oldestFirst([...list])
}

/** The Steam unlocks of a UTC period, from the ones kept as they were read (steam_unlocks), oldest first. */
export async function loadSteamPeriod(auth: SteamAuth, lang: string, kind: PeriodKind, start: string): Promise<RecentAchievement[]> {
  const { from, to } = rangeOf(kind, start)
  const rows = await queryRows<{ appid: number; apiname: string; unlocktime: string; title: string | null }>(
    `SELECT u.appid, u.apiname, EXTRACT(EPOCH FROM u.unlocked_at)::bigint AS unlocktime, g.title
     FROM steam_unlocks u
     LEFT JOIN score_games g ON g.user_id = u.user_id AND g.source = 'steam' AND g.game_id = u.appid
     WHERE u.user_id = $1 AND u.steamid = $2 AND u.unlocked_at >= to_timestamp($3) AND u.unlocked_at < to_timestamp($4)
     ORDER BY u.unlocked_at`,
    [auth.id, auth.steamid, from, to],
  )
  const unlocks = rows.map((r) => ({ appId: r.appid, gameTitle: r.title ?? `App ${r.appid}`, apiname: r.apiname, unlocktime: Number(r.unlocktime) }))
  return (await describe(auth, lang, unlocks)).map(toRecentAchievement)
}

/** The PSN trophies of a UTC period, from the stored snapshot, oldest first. */
export async function loadPsnPeriod(accountId: string, language: string, kind: PeriodKind, start: string): Promise<RecentAchievement[]> {
  const { from, to } = rangeOf(kind, start)
  const trophies = await loadPsnEarnedSince(accountId, new Date(from * 1000).toISOString(), language)
  return oldestFirst(trophies.filter((t) => parseUnlockTime(t.earnedAt) < to * 1000).map(psnToRecentAchievement))
}
