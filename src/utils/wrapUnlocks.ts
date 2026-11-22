import { raBadgeUrl, raImageUrl } from '@/utils/raAssets'
import { parseUnlockTime } from '@/utils/dates'
import { isConsoleShown } from '@/utils/consoleFilter'
import { gameKey } from '@/utils/gameRef'
import type { RecentAchievement } from '@/types/types'
import type { GameSource } from '@/types/game'
import type { TrophyGrade } from '@/types/psn'
import type { WrapNamed, WrapUnlock } from '@/types/wrap'

/** One unlock of the year as the builder works with it, whichever platform it came from. */
export type YearUnlock = {
  source: GameSource
  /** Unix seconds. */
  t: number
  gameId: number
  /** The platform's own key for the achievement. */
  key: string
  title: string
  gameTitle: string
  console: string | null
  gameArt: string | null
  badge: string | null
  /** RA's points; 0 elsewhere. */
  points: number
  trueRatio: number | null
  hardcore: boolean
  grade: TrophyGrade | null
  /** Share of players with it (0-100), when the platform's data already says. */
  rarity: number | null
}

const SEC = 1000

/** RA's year, raw (`loadRaYear`), or any platform's unlocks already in that shape (Xbox). */
export function fromRecent(source: GameSource, a: RecentAchievement): YearUnlock | null {
  const t = parseUnlockTime(a.Date) / SEC
  if (!Number.isFinite(t)) return null
  const ra = source === 'ra'
  return {
    source,
    t,
    gameId: a.GameID,
    key: String(a.Key ?? a.AchievementID),
    title: a.Title,
    gameTitle: a.GameTitle,
    console: a.ConsoleName || null,
    gameArt: ra ? (raImageUrl(a.GameIcon) ?? null) : (a.GameIconUrl ?? null),
    badge: ra ? (raBadgeUrl(a.BadgeName) ?? null) : (a.BadgeUrl ?? null),
    points: ra ? Number(a.Points) || 0 : 0,
    trueRatio: ra && Number.isFinite(Number(a.TrueRatio)) ? Number(a.TrueRatio) : null,
    hardcore: ra && String(a.HardcoreMode) === '1',
    grade: null,
    rarity: null,
  }
}

/** Unlocks inside `[from, cut)` of the games that are not hidden, on a console that is ticked. */
export function visibleUnlocks(
  unlocks: YearUnlock[],
  window: { from: number; cut: number },
  hiddenGames: ReadonlySet<string>,
  hiddenConsoles: ReadonlySet<string>,
): YearUnlock[] {
  return unlocks.filter(
    (u) =>
      u.t >= window.from &&
      u.t < window.cut &&
      !hiddenGames.has(gameKey(u.source, u.gameId)) &&
      (u.console === null || isConsoleShown(u.console, hiddenConsoles)),
  )
}

/** The compact form kept in the snapshot, oldest first. */
export function compactUnlocks(unlocks: YearUnlock[]): WrapUnlock[] {
  return [...unlocks].sort((a, b) => a.t - b.t).map((u) => [Math.floor(u.t), u.source, u.gameId, u.key])
}

/** How many unlocks at each end of the window keep their name: the page trims to its zone, so the first and last it shows may be a few in. */
export const NAMED_ENDS = 5

/** The key of an unlock in `WrapSnapshot.named`. */
export const unlockName = (source: GameSource, gameId: number, key: string) => `${gameKey(source, gameId)}:${key}`

/** The first and last `NAMED_ENDS` unlocks of the window (by time) among those, with the names they have. */
export function endsOf<T extends { t: number }>(unlocks: T[]): T[] {
  const sorted = [...unlocks].sort((a, b) => a.t - b.t)
  return sorted.length <= NAMED_ENDS * 2 ? sorted : [...sorted.slice(0, NAMED_ENDS), ...sorted.slice(-NAMED_ENDS)]
}

/** Names and badges of the window's ends, from unlocks that carry them; one without a title is left out (the page says its game). */
export function namedEnds(unlocks: YearUnlock[]): Record<string, WrapNamed> {
  return Object.fromEntries(endsOf(unlocks).filter((u) => u.title).map((u) => [unlockName(u.source, u.gameId, u.key), { title: u.title, badge: u.badge }]))
}
