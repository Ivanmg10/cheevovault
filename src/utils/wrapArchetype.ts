import type { WrapSnapshot } from '@/types/wrap'
import type { WrapYearFigures } from '@/utils/wrapYear'

/**
 * The label a player's year earns (docs/wrap-plan.md → The archetype): a short closed list, each with a rule over the
 * snapshot, checked in order, the first that holds wins, and a fallback that always holds. The night one depends on the
 * zone, so this runs in the browser with the figures `deriveYear` counted there. The names are in `T.wrap.archetypes`.
 */
export const ARCHETYPES = ['collector', 'retro', 'explorer', 'night', 'constant', 'loyal', 'allrounder', 'steady'] as const
export type Archetype = (typeof ARCHETYPES)[number]

/** The thresholds, in one place to tune on real data (the plan's "left to decide"). */
export const ARCHETYPE_RULES = {
  collectorMin: 3,
  collectorShare: 0.15,
  retroShare: 0.7,
  explorerGames: 25,
  explorerCompletedShare: 0.05,
  nightShare: 0.4,
  constantDays: 60,
  loyalShare: 0.4,
  allroundShare: 0.15,
  allroundPlatforms: 3,
} as const

type Input = Pick<WrapSnapshot, 'games' | 'gamesPlayed' | 'completed'>

/** One game's biggest share of the year's hours or of its unlocks (0 to 1). */
function topGameShare(games: WrapSnapshot['games']): number {
  const share = (value: (g: WrapSnapshot['games'][number]) => number) => {
    const total = games.reduce((a, g) => a + value(g), 0)
    return total ? Math.max(...games.map(value)) / total : 0
  }
  return Math.max(share((g) => g.minutes ?? 0), share((g) => g.unlocks))
}

export function archetypeOf(snapshot: Input, figures: WrapYearFigures): Archetype {
  const R = ARCHETYPE_RULES
  const played = Math.max(snapshot.gamesPlayed, 1)
  const completed = snapshot.completed.length
  const shares = Object.values(figures.bySource).map((n) => n / Math.max(figures.total, 1))

  if (completed >= R.collectorMin && completed / played >= R.collectorShare) return 'collector'
  if ((figures.bySource.ra ?? 0) / Math.max(figures.total, 1) >= R.retroShare) return 'retro'
  if (snapshot.gamesPlayed >= R.explorerGames && completed / played < R.explorerCompletedShare) return 'explorer'
  if (figures.total > 0 && figures.nightShare >= R.nightShare) return 'night'
  if ((figures.streak?.days ?? 0) >= R.constantDays) return 'constant'
  if (topGameShare(snapshot.games) >= R.loyalShare) return 'loyal'
  if (shares.filter((s) => s >= R.allroundShare).length >= R.allroundPlatforms) return 'allrounder'
  return 'steady'
}
