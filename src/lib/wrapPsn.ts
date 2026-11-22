import { withEnrichment } from '@/lib/psnClient'
import { loadPsnEarnedSince, loadPsnGames, loadPsnPlayer } from '@/lib/psnStore'
import { validCompletionDate } from '@/utils/completionDates'
import { gameKey } from '@/utils/gameRef'
import { rarestOf } from '@/utils/wrapRarity'
import type { GameMeta } from '@/utils/wrapGames'
import type { PlatformRead } from '@/utils/wrapAssemble'
import type { YearUnlock } from '@/utils/wrapUnlocks'
import type { WrapCompleted, WrapRare } from '@/types/wrap'

export type PsnYear = {
  read: PlatformRead
  meta: GameMeta[]
  /** The played titles behind each trophy set (`game key` to the keys in `playtime_days`). */
  playedAs: Map<string, string[]>
}

/**
 * The account's year from the stored snapshot (`psnStore`): never a call to Sony. Throws when the snapshot is not
 * there yet (not synced, hidden profile, the year not whole), so the wrap leaves PSN out rather than draw half of it.
 */
export async function readPsn(accountId: string, window: { from: number; cut: number }): Promise<PsnYear> {
  const player = await loadPsnPlayer(accountId)
  if (!player || player.state !== 'ok' || !player.titlesAt || player.yearAt === null) throw new Error('psn-snapshot-not-ready')
  const stored = await loadPsnGames(accountId)
  // The library's own completion rule (`withCompletion` through `withEnrichment`, as `psnLibrary`): a game with no DLC
  // is complete at its last trophy, one with DLC at its base set's stored date. The store keeps only the latter.
  const storedAt = new Map(stored.map((s) => [s.game.titleId, s.completedAt]))
  const games = withEnrichment(stored.map((s) => s.game), player.enrichment, (g) => storedAt.get(g.titleId) ?? null)
  const byId = new Map(games.map((g) => [g.id, g]))

  const trophies = await loadPsnEarnedSince(accountId, new Date(window.from * 1000).toISOString(), player.language)
  const unlocks: YearUnlock[] = trophies.map((t) => ({
    source: 'psn',
    t: Date.parse(t.earnedAt) / 1000,
    gameId: t.gameId,
    key: String(t.trophyId),
    title: t.name,
    gameTitle: t.gameTitle,
    console: byId.get(t.gameId)?.consoleName ?? null,
    gameArt: byId.get(t.gameId)?.coverUrl ?? t.gameIconUrl,
    badge: t.iconUrl,
    points: 0,
    trueRatio: null,
    hardcore: false,
    grade: t.type,
    rarity: t.rarity,
  }))
  const completed: WrapCompleted[] = games.flatMap((g) => {
    const at = validCompletionDate(g.completedAt)
    const t = at ? Date.parse(at) / 1000 : NaN
    return at && t >= window.from && t < window.cut
      ? [{ source: 'psn' as const, id: g.id, title: g.title, console: g.consoleName || null, art: g.coverUrl ?? g.imageIcon ?? null, at: new Date(at).toISOString(), kind: g.earned.platinum > 0 ? ('platinum' as const) : ('completion' as const) }]
      : []
  })
  const meta = games.map((g) => ({ source: 'psn' as const, id: g.id, title: g.title, console: g.consoleName || null, art: g.coverUrl ?? g.imageIcon ?? null }))
  const playedAs = new Map(games.filter((g) => g.playedAs?.length).map((g) => [gameKey('psn', g.id), g.playedAs]))
  return { read: { unlocks, completed }, meta, playedAs }
}

/** The year's rarest trophies: Sony's own rarity, stored with each trophy. */
export function psnRarest(unlocks: YearUnlock[]): WrapRare[] {
  return rarestOf(unlocks, (u) => u.rarity)
}
