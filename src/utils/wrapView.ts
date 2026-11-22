import type { GameSource } from '@/types/game'
import type { WrapComparison, WrapCompleted, WrapFigure, WrapGame, WrapSnapshot } from '@/types/wrap'
import { archetypeOf, type Archetype } from '@/utils/wrapArchetype'
import { coverWall, deriveYear, gameSpan, hoursStartedThisYear, mostPlayed, mostPlayedOf, mostUnlocked, streakBySource, type WrapArt, type WrapYearFigures } from '@/utils/wrapYear'

/**
 * Everything the wrap page draws, worked out once from a snapshot and the player's zone: a block whose data is
 * missing is `null` or empty here, and the page leaves it out rather than draw it empty.
 */
export type WrapSpan = { days: number; from: string; to: string }
export type WrapRankedGame = { game: WrapGame; span: WrapSpan | null }

export type WrapView = {
  snapshot: WrapSnapshot
  year: WrapYearFigures
  /** Each platform's own longest streak, the longest first. */
  streakBy: ReturnType<typeof streakBySource>
  /** Platforms with unlocks in the year, the biggest first. */
  platforms: GameSource[]
  byAchievements: { game: WrapGame; span: WrapSpan | null; next: WrapGame[] } | null
  byHours: { game: WrapGame; next: WrapGame[]; since: string | null } | null
  finished: WrapCompleted[]
  /** RA's "Con más logros" with the span of each. */
  raTop: WrapRankedGame[]
  /** Steam's and PlayStation's "Más jugados", each with at least three games with hours. */
  played: Partial<Record<GameSource, WrapGame[]>>
  archetype: Archetype
  comparisons: [WrapFigure, WrapComparison][]
  wall: WrapArt[]
}

const COMPARED: WrapFigure[] = ['achievements', 'streak', 'completed', 'points']

export function buildWrapView(snapshot: WrapSnapshot, zone?: string): WrapView {
  const year = deriveYear(snapshot, zone)
  const spanOf = (g: WrapGame) => gameSpan(year.unlocks, g.source, g.id, zone)
  const top = mostUnlocked(snapshot.games, undefined, 5)
  const hours = mostPlayed(snapshot.games, undefined, 5)
  const platforms = (Object.entries(year.bySource) as [GameSource, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([s]) => s)

  return {
    snapshot,
    year,
    platforms,
    streakBy: streakBySource(year.unlocks, zone),
    byAchievements: top[0] ? { game: top[0], span: spanOf(top[0]), next: top.slice(1) } : null,
    byHours: hours[0] ? { game: hours[0], next: hours.slice(1), since: hoursStartedThisYear(snapshot) } : null,
    finished: [...snapshot.completed].sort((a, b) => a.at.localeCompare(b.at)),
    raTop: mostUnlocked(snapshot.games, 'ra').map((game) => ({ game, span: spanOf(game) })),
    played: Object.fromEntries((['steam', 'psn', 'ra'] as const).map((s) => [s, mostPlayedOf(snapshot.games, s)]).filter(([, g]) => g.length)),
    archetype: archetypeOf(snapshot, year),
    comparisons: COMPARED.flatMap((f) => (snapshot.comparisons[f] ? [[f, snapshot.comparisons[f]!] as [WrapFigure, WrapComparison]] : [])),
    wall: coverWall(snapshot, 10),
  }
}
