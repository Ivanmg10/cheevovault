import { xboxLanguage, xboxRecentAchievements } from '@/lib/xboxClient'
import { xboxToRecentAchievement } from '@/utils/xboxMappers'
import { fromRecent } from '@/utils/wrapUnlocks'
import type { PlatformRead } from '@/utils/wrapAssemble'

/** Admin-only, like Xbox everywhere (`canUseXbox`: the caller asks): the year's achievements through OpenXBL's cached reader. Its 100 % games are not counted (no rule here yet). */
export async function readXbox(userId: string, xuid: string, lang: string): Promise<PlatformRead> {
  const year = await xboxRecentAchievements(xuid, 'year', 366, userId, xboxLanguage(lang))
  return { unlocks: year.flatMap((a) => fromRecent('xbox', xboxToRecentAchievement(a)) ?? []), completed: [] }
}
