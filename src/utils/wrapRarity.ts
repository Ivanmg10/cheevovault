import type { WrapRare } from '@/types/wrap'
import type { YearUnlock } from '@/utils/wrapUnlocks'

/** The share of players with an achievement (0-100), from how many have it over how many played the game. Null when it cannot be told. */
export function shareOfPlayers(awarded: number, players: number): number | null {
  if (!(players > 0) || !(awarded >= 0)) return null
  return Math.min(100, (awarded / players) * 100)
}

export const toRare = (u: YearUnlock, rarity: number): WrapRare => ({
  source: u.source,
  gameId: u.gameId,
  gameTitle: u.gameTitle,
  title: u.title,
  badge: u.badge,
  rarity,
  t: Math.floor(u.t),
})

/** The `count` rarest of the unlocks with their rarity, rarest first; an unlock with no rarity is out, and one achievement counts once. */
export function pickRarest(unlocks: YearUnlock[], rarityOf: (u: YearUnlock) => number | null, count = 3): { u: YearUnlock; rarity: number }[] {
  const seen = new Set<string>()
  return unlocks
    .flatMap((u) => {
      const rarity = rarityOf(u)
      return rarity === null || !(rarity >= 0) ? [] : [{ u, rarity }]
    })
    .sort((a, b) => a.rarity - b.rarity || a.u.t - b.u.t)
    .filter(({ u }) => {
      const id = `${u.source}:${u.gameId}:${u.key}`
      return seen.has(id) ? false : (seen.add(id), true)
    })
    .slice(0, count)
}

export function rarestOf(unlocks: YearUnlock[], rarityOf: (u: YearUnlock) => number | null, count = 3): WrapRare[] {
  return pickRarest(unlocks, rarityOf, count).map(({ u, rarity }) => toRare(u, rarity))
}

/** The rarest across platforms: each platform's own list merged, rarest first. */
export function mergeRarest(lists: WrapRare[][], count = 3): WrapRare[] {
  return lists.flat().sort((a, b) => a.rarity - b.rarity || a.t - b.t).slice(0, count)
}
