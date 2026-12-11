import { consolesOf } from '@/utils/consoleFilter'
import type { TrophyCounts } from '@/types/psn'
import type { WrapPsnBlock, WrapRaBlock, WrapRare, WrapSteamBlock, WrapXboxBlock } from '@/types/wrap'
import type { YearUnlock } from '@/utils/wrapUnlocks'

const gamesOf = (unlocks: YearUnlock[]) => new Set(unlocks.map((u) => u.gameId)).size

export function xboxBlock(unlocks: YearUnlock[]): WrapXboxBlock {
  return { unlocks: unlocks.length, games: gamesOf(unlocks) }
}

export function steamBlock(unlocks: YearUnlock[], rarest: WrapRare[], avgRarity: number | null, perfect: number): WrapSteamBlock {
  return { unlocks: unlocks.length, games: gamesOf(unlocks), rarest, avgRarity, perfect }
}

/** Consoles of the year with the games and unlocks on each, most unlocks first. A game on two consoles counts on both. */
function consolesWith(unlocks: YearUnlock[]): WrapRaBlock['consoles'] {
  const by = new Map<string, { games: Set<number>; unlocks: number }>()
  for (const u of unlocks) {
    for (const name of consolesOf(u.console)) {
      const entry = by.get(name) ?? { games: new Set<number>(), unlocks: 0 }
      entry.games.add(u.gameId)
      entry.unlocks++
      by.set(name, entry)
    }
  }
  return [...by].map(([name, e]) => ({ name, games: e.games.size, unlocks: e.unlocks })).sort((a, b) => b.unlocks - a.unlocks || a.name.localeCompare(b.name))
}

/** The most valuable unlock of the year: the most points, then the harder (true ratio). */
function mostValuable(unlocks: YearUnlock[]): WrapRaBlock['mostValuable'] {
  const best = [...unlocks].sort((a, b) => b.points - a.points || (b.trueRatio ?? 0) - (a.trueRatio ?? 0) || a.t - b.t)[0]
  if (!best || best.points <= 0) return null
  return { source: 'ra', gameId: best.gameId, gameTitle: best.gameTitle, title: best.title, badge: best.badge, points: best.points, t: Math.floor(best.t) }
}

export function raBlock(unlocks: YearUnlock[], rarest: WrapRare[]): WrapRaBlock {
  const hard = unlocks.filter((u) => u.hardcore)
  const points = hard.reduce((sum, u) => sum + u.points, 0)
  const truePoints = hard.reduce((sum, u) => sum + (u.trueRatio ?? 0), 0)
  return {
    unlocks: unlocks.length,
    hardcore: hard.length,
    softcore: unlocks.length - hard.length,
    points,
    truePoints,
    retroRatio: points > 0 ? truePoints / points : null,
    mostValuable: mostValuable(unlocks),
    consoles: consolesWith(unlocks),
    rarest,
  }
}

/** PS5 games carry "PS5" in their console label; the rest of what Sony lists counts as PS4 (PS3 and Vita are rare enough to fold in). */
const isPs5 = (u: YearUnlock) => consolesOf(u.console).includes('PS5')

export function psnBlock(unlocks: YearUnlock[], rarest: WrapRare[]): WrapPsnBlock {
  const grades: TrophyCounts = { bronze: 0, silver: 0, gold: 0, platinum: 0 }
  for (const u of unlocks) if (u.grade) grades[u.grade]++
  const gen = (list: YearUnlock[]) => ({ games: gamesOf(list), unlocks: list.length })
  return { unlocks: unlocks.length, games: gamesOf(unlocks), grades, ps5: gen(unlocks.filter(isPs5)), ps4: gen(unlocks.filter((u) => !isPs5(u))), rarest }
}
