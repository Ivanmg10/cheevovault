import { xboxLanguage, xboxLibrary, xboxRecentAchievements } from '@/lib/xboxClient'
import { xboxToRecentAchievement } from '@/utils/xboxMappers'
import { fromRecent } from '@/utils/wrapUnlocks'
import type { PlatformRead } from '@/utils/wrapAssemble'

/**
 * Admin-only, like Xbox everywhere (`canUseXbox`: the caller asks): the year's achievements through OpenXBL's cached
 * reader. Each unlock takes its game's consoles from the library ("Xbox 360", "Xbox Series · PC"), as
 * `useConsoleVisibility` reads them, so the player's unticked consoles leave it out; the feed alone only says "Xbox".
 * Its 100 % games are not counted (no rule here yet).
 */
export async function readXbox(userId: string, xuid: string, lang: string): Promise<PlatformRead> {
  const [year, library] = await Promise.all([xboxRecentAchievements(xuid, 'year', 366, userId, xboxLanguage(lang)), xboxLibrary(xuid, userId)])
  const consoleOf = new Map(library.map((g) => [g.id, g.consoleName]))
  const unlocks = year.flatMap((a) => fromRecent('xbox', xboxToRecentAchievement(a)) ?? [])
  return { unlocks: unlocks.map((u) => ({ ...u, console: consoleOf.get(u.gameId) || u.console })), completed: [] }
}
