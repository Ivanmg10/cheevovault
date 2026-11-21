import { withCache } from '@/lib/raCache'
import { getGameInfoAndUserProgress, getUserAwards } from '@/lib/raClient'
import { loadRaYear } from '@/lib/raYear'
import { readRaKey } from '@/lib/raKey'
import { mapWithConcurrency } from '@/lib/steamProgress'
import { raLatestCompletionAward } from '@/utils/completionDates'
import { unlockIso } from '@/utils/dates'
import { raImageUrl } from '@/utils/raAssets'
import { rarestOf, shareOfPlayers } from '@/utils/wrapRarity'
import { fromRecent, type YearUnlock } from '@/utils/wrapUnlocks'
import type { PlatformRead } from '@/utils/wrapAssemble'
import type { RecentAchievement, UserAwards } from '@/types/types'
import type { WrapCompleted, WrapRare } from '@/types/wrap'

const AWARDS_TTL = 15 * 60 * 1000
const GAME_TTL = 24 * 60 * 60 * 1000
/** The games whose rarity is asked of RA: the ones with the hardest unlocks, by RA's own weight. */
const RARITY_GAMES = 4
const CONCURRENCY = 2

export type RaUser = { rausername: string | null; raid: string | null }

/** The credentials to read RA with, the player's own; null when there is no usable key (the wrap then has no RA block). */
export function raCredentials(user: RaUser): { rausername: string; key: string } | null {
  if (!user.rausername) return null
  const key = readRaKey(user.raid)
  return key ? { rausername: user.rausername, key } : null
}

/** Mastery and completion awards, one per game (the latest date); a game with a mastery is a `mastery`. Shares the awards route's cache. */
export function completedFromAwards(awards: UserAwards): WrapCompleted[] {
  const list = awards.VisibleUserAwards ?? []
  const games = new Set(list.filter((a) => a.AwardType === 'Mastery/Completion').map((a) => a.AwardData))
  return [...games].flatMap((id) => {
    const at = unlockIso(raLatestCompletionAward(list, id))
    const first = list.find((a) => a.AwardType === 'Mastery/Completion' && a.AwardData === id)!
    const mastered = list.some((a) => a.AwardType === 'Mastery/Completion' && a.AwardData === id && a.AwardDataExtra === 1)
    return at ? [{ source: 'ra' as const, id, title: first.Title, console: first.ConsoleName || null, art: raImageUrl(first.ImageIcon) ?? null, at, kind: mastered ? ('mastery' as const) : ('completion' as const) }] : []
  })
}

/** The year's unlocks and the awards of the player's own RA account. Throws when RA cannot be read: the platform is then left out. */
export async function readRa(userId: string, creds: { rausername: string; key: string }): Promise<PlatformRead> {
  const [year, awards] = await Promise.all([
    loadRaYear(userId, creds.rausername, creds.key),
    withCache<UserAwards>(`userAwards_v1:${userId}`, AWARDS_TTL, async () => (await getUserAwards(creds.rausername, creds.key)) as UserAwards, (d) => d !== null && typeof d === 'object' && 'TotalAwardsCount' in d),
  ])
  const unlocks = (year as RecentAchievement[]).flatMap((a) => fromRecent('ra', a) ?? [])
  return { unlocks, completed: completedFromAwards(awards) }
}

type GameShares = { players: number; hardcorePlayers: number; awarded: Record<string, [number, number]> }

/** How many players have each achievement of a game, as RA counts them (kept a day, for everyone). */
function gameShares(creds: { rausername: string; key: string }, gameId: number): Promise<GameShares> {
  return withCache<GameShares>(
    `wrapRaShares_v1:${gameId}`,
    GAME_TTL,
    async () => {
      const game = (await getGameInfoAndUserProgress(creds.rausername, creds.key, gameId)) as {
        NumDistinctPlayers?: number
        NumDistinctPlayersHardcore?: number
        Achievements?: Record<string, { NumAwarded?: number; NumAwardedHardcore?: number } | undefined>
      }
      const awarded = Object.fromEntries(Object.entries(game.Achievements ?? {}).map(([id, a]) => [id, [a?.NumAwarded ?? 0, a?.NumAwardedHardcore ?? 0] as [number, number]]))
      return { players: game.NumDistinctPlayers ?? 0, hardcorePlayers: game.NumDistinctPlayersHardcore ?? 0, awarded }
    },
    (d) => d !== null && typeof d === 'object' && 'awarded' in d,
  )
}

/** The games to ask RA about: those holding the unlocks with the highest true ratio per point, the hardest of the year. */
export function hardestGames(unlocks: YearUnlock[], count = RARITY_GAMES): number[] {
  const best = new Map<number, number>()
  for (const u of unlocks) {
    if (u.points > 0 && u.trueRatio !== null) best.set(u.gameId, Math.max(best.get(u.gameId) ?? 0, u.trueRatio / u.points))
  }
  return [...best].sort((a, b) => b[1] - a[1]).slice(0, count).map(([id]) => id)
}

/** The year's rarest RA unlocks. A game RA cannot tell about is skipped (logged), never the whole answer. */
export async function raRarest(creds: { rausername: string; key: string }, unlocks: YearUnlock[]): Promise<WrapRare[]> {
  const ids = hardestGames(unlocks)
  const shares = new Map<number, GameShares>()
  await mapWithConcurrency(ids, CONCURRENCY, async (id) => {
    try {
      shares.set(id, await gameShares(creds, id))
    } catch (err) {
      console.error('[wrapRa] rarity', id, err)
    }
  })
  return rarestOf(unlocks, (u) => {
    const game = shares.get(u.gameId)
    const counts = game?.awarded[u.key]
    if (!game || !counts) return null
    return u.hardcore ? shareOfPlayers(counts[1], game.hardcorePlayers) : shareOfPlayers(counts[0], game.players)
  })
}
