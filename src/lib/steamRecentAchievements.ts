import { storedUnlocks } from '@/lib/steamUnlocks'
import { visibleGamesForUser } from '@/lib/gameVisibility'
import { loadGlobalPct, loadOwnedGames, loadPlayerAchievements, loadSchema, mapWithConcurrency, SteamAuth } from '@/lib/steamProgress'
import { lastPlayedGames, lastPlayedOf, unixToIso } from '@/utils/steamMappers'
import type {
  SteamRecentAchievement,
  SteamSchemaAchievement,
} from '@/types/steam'

/** Recent games scanned for unlocks — new achievements come from games played lately. */
const GAMES_SCANNED = 10
const CONCURRENCY = 4
/**
 * Unlocks the profile column may show: as many rows as fit a tall screen (#202), with a few to spare
 * for hidden games. Only a game that makes the list costs its schema (cached per language).
 */
const RECENT_MAX = 12
/**
 * Games scanned for the activity window. Each costs one unlock-list call
 * (cached per player for an hour), so the most recently played are kept.
 */
const ACTIVITY_GAMES_MAX = 30

type Unlock = { appId: number; gameTitle: string; apiname: string; unlocktime: number }

/**
 * Every dated unlock in the given games. A game that fails is skipped rather
 * than failing the list. Unlocks with no timestamp predate Steam keeping them.
 */
async function unlocksOf(auth: SteamAuth, games: { appid: number; name?: string }[]): Promise<Unlock[]> {
  const perGame = await mapWithConcurrency(games, CONCURRENCY, async (game) => {
    try {
      return { game, unlocks: await loadPlayerAchievements(auth, game.appid) }
    } catch (err) {
      console.error('[steamRecentAchievements] unlocks', game.appid, err)
      return { game, unlocks: [] }
    }
  })
  return perGame.flatMap(({ game, unlocks }) =>
    unlocks
      .filter((u) => u.achieved === 1 && u.unlocktime > 0)
      .map((u) => ({ appId: game.appid, gameTitle: game.name ?? `App ${game.appid}`, apiname: u.apiname, unlocktime: u.unlocktime })),
  )
}

/**
 * Names, badges and global rarity for a list of unlocks, from their games'
 * schemas (cached per language) and global percentages (cached for everyone).
 * An unlock whose definition is missing falls back to its api name.
 */
export async function describe(auth: SteamAuth, lang: string, unlocks: Unlock[]): Promise<SteamRecentAchievement[]> {
  const appIds = [...new Set(unlocks.map((u) => u.appId))]
  const [schemas, rarity] = await Promise.all([
    Promise.all(
      appIds.map(async (appId): Promise<[number, SteamSchemaAchievement[]]> => {
        try {
          return [appId, await loadSchema(appId, auth.apiKey, lang)]
        } catch (err) {
          console.error('[steamRecentAchievements] schema', appId, err)
          return [appId, []]
        }
      }),
    ).then((entries) => new Map(entries)),
    Promise.all(
      appIds.map(async (appId): Promise<[number, Map<string, number>]> => [appId, await loadGlobalPct(appId)]),
    ).then((entries) => new Map(entries)),
  ])

  return unlocks.map((u) => {
    const def = schemas.get(u.appId)?.find((d) => d.name === u.apiname)
    return {
      appId: u.appId,
      gameTitle: u.gameTitle,
      apiname: u.apiname,
      title: def?.displayName || u.apiname,
      badgeUrl: def?.icon ?? '',
      unlockedAt: unixToIso(u.unlocktime)!,
      globalPct: rarity.get(u.appId)?.get(u.apiname) ?? null,
    }
  })
}

/**
 * The player's latest unlocks across their recently played games — Steam has
 * no single "recent achievements" call like RA's, so it is assembled:
 *
 * 1. the recently played games the player has not hidden (a hidden game's unlocks would fill the list and
 *    then be dropped by the route, leaving the card short, #202),
 * 2. each game's unlock list (cached per player, shared with the game page),
 * 3. the newest `limit` unlocks overall,
 * 4. names and badges from those games' schemas (cached per language).
 *
 * Only the games that make the final list need a schema.
 */
export async function loadRecentAchievements(
  auth: SteamAuth,
  lang: string,
  limit = RECENT_MAX,
): Promise<SteamRecentAchievement[]> {
  // The games played last, from the owned list: Steam's recent list covers two
  // weeks only, and someone who stopped a while ago would see no unlocks at all.
  const owned = await loadOwnedGames(auth)
  const withStats = (owned?.response?.games ?? []).filter((g) => g.has_community_visible_stats)
  const games = lastPlayedGames(await visibleGamesForUser(auth.id, withStats, 'steam', (g) => g.appid), GAMES_SCANNED)
  const newest = (await unlocksOf(auth, games))
    .sort((a, b) => b.unlocktime - a.unlocktime)
    .slice(0, limit)
  return describe(auth, lang, newest)
}

/**
 * Every unlock of the last `days` days, newest first — what the main page's
 * activity heatmap, daily chart and most-active games need for Steam, and what
 * the streak needs over a year.
 *
 * "Recently played" only covers two weeks, so the games come from the library
 * instead: those with stats last played inside the window. The `maxGames` played
 * last are read now (each costs an unlock-list call, cached per player); every
 * other game of the window comes from the unlocks kept as they were read
 * (steamUnlocks), which the background score refresh fills for every played
 * game. A game never read yet by either is missing until it is.
 */
export async function loadActivityAchievements(
  auth: SteamAuth,
  lang: string,
  days = 60,
  now = Date.now(),
  maxGames = ACTIVITY_GAMES_MAX,
): Promise<SteamRecentAchievement[]> {
  const cutoff = Math.floor(now / 1000) - days * 86_400
  const owned = await loadOwnedGames(auth)
  const played = lastPlayedGames(
    (owned?.response?.games ?? []).filter((g) => g.has_community_visible_stats && lastPlayedOf(g, now) >= cutoff),
    Infinity,
    now,
  )
  const live = played.slice(0, maxGames)
  // The rest of the window's games, from the unlocks kept as they were read (the score
  // refresh reads every played game): only games the owned list still shows, so a
  // profile made private shows nothing here either.
  const rest = played.slice(maxGames)
  const titles = new Map(rest.map((g) => [g.appid, g.name ?? `App ${g.appid}`]))
  const [read, kept] = await Promise.all([
    unlocksOf(auth, live),
    storedUnlocks(auth.id, auth.steamid, [...titles.keys()], cutoff),
  ])
  const fromStore = kept.map((u) => ({ ...u, gameTitle: titles.get(u.appId)! }))

  const inWindow = [...read, ...fromStore]
    .filter((u) => u.unlocktime >= cutoff)
    .sort((a, b) => b.unlocktime - a.unlocktime)
  return describe(auth, lang, inWindow)
}
