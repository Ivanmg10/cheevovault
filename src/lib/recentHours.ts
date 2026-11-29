import { loadPlaytimeWindow, type PlaytimeSource } from '@/lib/playtimeDays'
import { loadPsnPlayer } from '@/lib/psnStore'
import { utcDay } from '@/utils/dates'
import { minutesInRange } from '@/utils/playtime'

/** One game's minutes played in the window; `title` and `iconUrl` only for PSN, where a key is a played title (`CUSA…_00`). */
export type RecentHour = { gameKey: string; minutes: number; title?: string; iconUrl?: string | null }
export type RecentHours = { ra: RecentHour[]; steam: RecentHour[]; psn: RecentHour[] }

const WINDOW_DAYS = 30
const TOP = 20

async function topOf(userId: number, source: PlaytimeSource, fromDay: string, toDay: string): Promise<RecentHour[]> {
  const minutes = minutesInRange(await loadPlaytimeWindow(userId, source, fromDay, toDay), fromDay, toDay)
  return [...minutes].map(([gameKey, m]) => ({ gameKey, minutes: m })).sort((a, b) => b.minutes - a.minutes).slice(0, TOP)
}

/**
 * The hours of the last 30 days per game and platform (the "Most hours" card), from the days kept (#208): database
 * only, never a platform. Xbox keeps no hours per day. The caller filters hidden games.
 */
export async function loadRecentHours(userId: number, accountId: string | null, now = Date.now()): Promise<RecentHours> {
  const fromDay = utcDay(now - WINDOW_DAYS * 86_400_000)
  const toDay = utcDay(now)
  const [ra, steam, psn] = await Promise.all([
    topOf(userId, 'ra', fromDay, toDay),
    topOf(userId, 'steam', fromDay, toDay),
    accountId ? topOf(userId, 'psn', fromDay, toDay) : [],
  ])
  const played = accountId && psn.length ? ((await loadPsnPlayer(accountId))?.enrichment?.played ?? []) : []
  const byTitle = new Map(played.map((p) => [p.titleId, p]))
  return {
    ra,
    steam,
    psn: psn.map((h) => ({ ...h, title: byTitle.get(h.gameKey)?.name, iconUrl: byTitle.get(h.gameKey)?.iconUrl ?? null })),
  }
}
