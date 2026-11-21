import type { WrapComparison, WrapComparisons, WrapFigure, WrapFigures } from '@/types/wrap'

/** A figure is compared only when this many players have it: fewer is a handful of people, not "the players". */
export const MIN_PLAYERS = 20

export const FIGURES: readonly WrapFigure[] = ['achievements', 'completed', 'streak', 'points']

/**
 * Where each player stands among all (`figures` of every snapshot of the year, the same year and the same UTC
 * clock): the share of the players who have the figure that have strictly less than them. A figure is left out
 * for a player who has none of it, and for everyone when fewer than `MIN_PLAYERS` have it. Nobody is named.
 */
export function compareAll<K>(everyone: ReadonlyMap<K, WrapFigures>): Map<K, WrapComparisons> {
  const out = new Map<K, WrapComparisons>([...everyone.keys()].map((k) => [k, {}]))
  for (const figure of FIGURES) {
    const values = [...everyone.values()].map((f) => f[figure]).filter((v) => v > 0).sort((a, b) => a - b)
    if (values.length < MIN_PLAYERS) continue
    for (const [key, figures] of everyone) {
      const value = figures[figure]
      if (!(value > 0)) continue
      const comparison: WrapComparison = { value, percent: Math.floor((100 * below(values, value)) / values.length), players: values.length }
      out.get(key)![figure] = comparison
    }
  }
  return out
}

/** How many of the sorted values are strictly less than `value` (binary search). */
function below(sorted: number[], value: number): number {
  let lo = 0
  let hi = sorted.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (sorted[mid] < value) lo = mid + 1
    else hi = mid
  }
  return lo
}
