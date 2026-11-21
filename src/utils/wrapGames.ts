import { gameKey } from '@/utils/gameRef'
import type { GameSource } from '@/types/game'
import type { WrapGame } from '@/types/wrap'
import type { YearUnlock } from '@/utils/wrapUnlocks'

export type GameMeta = { source: GameSource; id: number; title: string; console: string | null; art: string | null }

/** More games than this are not kept in the snapshot (a heavy year has about a hundred). */
export const MAX_WRAP_GAMES = 300

export type GameFacts = { games: WrapGame[]; played: number; fresh: number }

/**
 * The year's games: every game with an unlock or with hours, most unlocks first. `minutes` is per game key
 * (`source:id`); `meta` names the games that have hours and no unlock (and gives art to those missing it);
 * `known` are the games whose history the score holds, and `before` those among them with an unlock before the
 * year: a known game with none is new. A game whose history is unknown is never called new.
 */
export function gameFacts(
  unlocks: YearUnlock[],
  minutes: ReadonlyMap<string, number>,
  meta: ReadonlyMap<string, GameMeta>,
  known: ReadonlySet<string>,
  before: ReadonlySet<string>,
): GameFacts {
  const byGame = new Map<string, WrapGame>()
  for (const u of unlocks) {
    const key = gameKey(u.source, u.gameId)
    const game = byGame.get(key)
    if (game) game.unlocks++
    else byGame.set(key, { source: u.source, id: u.gameId, title: u.gameTitle || meta.get(key)?.title || '', console: u.console, art: u.gameArt ?? meta.get(key)?.art ?? null, unlocks: 1, minutes: null, isNew: false })
  }
  for (const [key, mins] of minutes) {
    const game = byGame.get(key)
    if (game) game.minutes = mins
    else if (mins > 0 && meta.has(key)) {
      const m = meta.get(key)!
      byGame.set(key, { source: m.source, id: m.id, title: m.title, console: m.console, art: m.art, unlocks: 0, minutes: mins, isNew: false })
    }
  }
  for (const [key, game] of byGame) game.isNew = game.unlocks > 0 && known.has(key) && !before.has(key)
  const all = [...byGame.values()].sort((a, b) => b.unlocks - a.unlocks || (b.minutes ?? 0) - (a.minutes ?? 0))
  return { games: all.slice(0, MAX_WRAP_GAMES), played: all.length, fresh: all.filter((g) => g.isNew).length }
}
