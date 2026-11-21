import { queryRows } from '@/lib/queryRows'
import { loadGlobalPct, loadSchema, mapWithConcurrency } from '@/lib/steamProgress'
import { steamAssetUrl } from '@/lib/steamAssets'
import { latestFullSetCompletedAt } from '@/utils/completionDates'
import { pickRarest, toRare } from '@/utils/wrapRarity'
import type { PlatformRead } from '@/utils/wrapAssemble'
import type { YearUnlock } from '@/utils/wrapUnlocks'
import type { WrapCompleted, WrapRare } from '@/types/wrap'

const CONCURRENCY = 3
/** The games whose global percentages are read: the year's busiest, each one a (day-cached) Steam call. */
const RARITY_GAMES = 30

/** What the score holds of a Steam game: its name, and whether it is finished (`score_games`). */
export type SteamScoreGame = { id: number; title: string; total: number; completed: boolean }

type UnlockRow = { appid: number; apiname: string; at: string }

/** The kept unlocks of the player's Steam account inside `[from, cut)` (`steam_unlocks`, migrations/042). */
export async function readSteam(userId: string, steamid: string, games: SteamScoreGame[], window: { from: number; cut: number }): Promise<PlatformRead> {
  const titles = new Map(games.map((g) => [g.id, g]))
  const rows = await queryRows<UnlockRow>(
    `SELECT appid, apiname, extract(epoch FROM unlocked_at)::bigint AS at FROM steam_unlocks
      WHERE user_id = $1 AND steamid = $2 AND unlocked_at >= to_timestamp($3) AND unlocked_at < to_timestamp($4)`,
    [userId, steamid, window.from, window.cut],
  )
  const unlocks: YearUnlock[] = rows.map((r) => ({
    source: 'steam',
    t: Number(r.at),
    gameId: r.appid,
    key: r.apiname,
    title: '',
    gameTitle: titles.get(r.appid)?.title ?? '',
    console: null,
    gameArt: steamAssetUrl(r.appid, 'cover'),
    badge: null,
    points: 0,
    trueRatio: null,
    hardcore: false,
    grade: null,
    rarity: null,
  }))
  return { unlocks, completed: await steamCompleted(userId, steamid, games.filter((g) => g.completed), window) }
}

/**
 * The finished Steam games whose last unlock falls in the year, dated by the one rule for Steam
 * (`latestFullSetCompletedAt`: the latest unlock, only when every achievement of the set has a date).
 */
async function steamCompleted(userId: string, steamid: string, games: SteamScoreGame[], window: { from: number; cut: number }): Promise<WrapCompleted[]> {
  if (games.length === 0) return []
  const byId = new Map(games.map((g) => [g.id, g]))
  const rows = await queryRows<{ appid: number; n: number; last: string }>(
    `SELECT appid, count(*)::int AS n, extract(epoch FROM max(unlocked_at))::bigint AS last FROM steam_unlocks
      WHERE user_id = $1 AND steamid = $2 AND appid = ANY($3) GROUP BY appid`,
    [userId, steamid, [...byId.keys()]],
  )
  return rows.flatMap((r) => {
    const game = byId.get(r.appid)!
    const lastIso = new Date(Number(r.last) * 1000).toISOString()
    const set = Array.from({ length: game.total }, (_, i) => (i < r.n ? { earned: true, earnedAt: lastIso } : { earned: false, earnedAt: null }))
    const at = latestFullSetCompletedAt(set)
    const t = at ? Date.parse(at) / 1000 : NaN
    return at && t >= window.from && t < window.cut
      ? [{ source: 'steam' as const, id: game.id, title: game.title, console: null, art: steamAssetUrl(game.id, 'cover'), at, kind: 'perfect' as const }]
      : []
  })
}

/** The year's rarest Steam unlocks, named from the game's schema. A game Steam will not tell about is skipped, never the whole answer. */
export async function steamRarest(unlocks: YearUnlock[]): Promise<WrapRare[]> {
  const counts = new Map<number, number>()
  for (const u of unlocks) counts.set(u.gameId, (counts.get(u.gameId) ?? 0) + 1)
  const ids = [...counts].sort((a, b) => b[1] - a[1]).slice(0, RARITY_GAMES).map(([id]) => id)
  const pct = new Map<number, Map<string, number>>()
  await mapWithConcurrency(ids, CONCURRENCY, async (id) => void pct.set(id, await loadGlobalPct(id)))
  const top = pickRarest(unlocks, (u) => pct.get(u.gameId)?.get(u.key) ?? null)
  return Promise.all(top.map(({ u, rarity }) => named(toRare(u, rarity), u.key)))
}

/** The rare achievement with its own name and icon, when the schema (needs the app's key) has them; its key otherwise. */
async function named(rare: WrapRare, key: string): Promise<WrapRare> {
  const apiKey = process.env.STEAM_API_KEY?.trim()
  if (!apiKey) return { ...rare, title: key }
  try {
    const schema = await loadSchema(rare.gameId, apiKey, 'english')
    const entry = schema.find((a) => a.name === key)
    return { ...rare, title: entry?.displayName || key, badge: entry?.icon ?? null }
  } catch (err) {
    console.error('[wrapSteam] schema', rare.gameId, err)
    return { ...rare, title: key }
  }
}
