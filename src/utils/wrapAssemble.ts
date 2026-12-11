import { gameKey } from '@/utils/gameRef'
import { isConsoleShown } from '@/utils/consoleFilter'
import { canUseXbox } from '@/utils/xboxAccess'
import { gameFacts, type GameMeta } from '@/utils/wrapGames'
import { mergeRarest } from '@/utils/wrapRarity'
import { psnBlock, raBlock, steamBlock, xboxBlock } from '@/utils/wrapPlatforms'
import { wrapFigures } from '@/utils/wrapFigures'
import { wrapPoints, type PeriodRow } from '@/utils/wrapPoints'
import { compactUnlocks, namedEnds, visibleUnlocks, type YearUnlock } from '@/utils/wrapUnlocks'
import { wrapCut, wrapFrom } from '@/utils/wrapWindow'
import { WRAP_VERSION, type WrapCompleted, type WrapRare, type WrapSnapshot, type WrapSnapshotPass } from '@/types/wrap'
import type { GameSource } from '@/types/game'

/** What one platform gave for the year, before the player's hidden games and consoles are taken out. */
export type PlatformRead = { unlocks: YearUnlock[]; completed: WrapCompleted[]; rarest?: WrapRare[]; /** Steam: the average share of players over the unlocks whose share is known. */ avgRarity?: number | null }

export type Hidden = { games: ReadonlySet<string>; consoles: Partial<Record<GameSource, ReadonlySet<string>>> }

const NONE: ReadonlySet<string> = new Set()

/** A platform's year without the hidden games, the unticked consoles and what falls outside `[from, cut)`. */
export function visibleRead(source: GameSource, read: PlatformRead, window: { from: number; cut: number }, hidden: Hidden): PlatformRead {
  const consoles = hidden.consoles[source] ?? NONE
  const shown = (c: WrapCompleted) => {
    const t = Date.parse(c.at) / 1000
    return t >= window.from && t < window.cut && !hidden.games.has(gameKey(c.source, c.id)) && (c.console === null || isConsoleShown(c.console, consoles))
  }
  return { ...read, unlocks: visibleUnlocks(read.unlocks, window, hidden.games, consoles), completed: read.completed.filter(shown) }
}

export type AssembleInput = {
  year: number
  pass: WrapSnapshotPass
  now: number
  admin: boolean
  joinedThisYear: boolean
  /** Each platform read (already through `visibleRead`); a platform absent here was not linked or not allowed. */
  platforms: Partial<Record<GameSource, PlatformRead>>
  failed: GameSource[]
  minutes: ReadonlyMap<string, number>
  meta: ReadonlyMap<string, GameMeta>
  known: ReadonlySet<string>
  before: ReadonlySet<string>
  hoursSince: string | null
  periods: PeriodRow[]
  psnVerified: boolean
}

const SOURCES: readonly GameSource[] = ['ra', 'steam', 'psn', 'xbox']

/** One player's year, from what the platforms and the store gave. Pure: the reads are the caller's. Xbox only for an admin. */
export function assembleWrap(input: AssembleInput): WrapSnapshot {
  const { year, pass, platforms } = input
  const sources = SOURCES.filter((s) => platforms[s] && (s !== 'xbox' || canUseXbox(input.admin)))
  const reads = sources.map((s) => [s, platforms[s]!] as const)
  const unlocks = reads.flatMap(([, r]) => r.unlocks)
  const completed = reads.flatMap(([, r]) => r.completed).sort((a, b) => a.at.localeCompare(b.at))
  const facts = gameFacts(unlocks, input.minutes, input.meta, input.known, input.before)
  const of = (s: GameSource) => platforms[s]?.unlocks ?? []
  const rarest = (s: GameSource) => platforms[s]?.rarest ?? []
  const compact = compactUnlocks(unlocks)
  const points = wrapPoints(year, input.periods)
  return {
    version: WRAP_VERSION,
    year,
    pass,
    builtAt: new Date(input.now).toISOString(),
    from: wrapFrom(year),
    cut: wrapCut(year, pass, input.now),
    joinedThisYear: input.joinedThisYear,
    platforms: sources,
    failed: input.failed,
    unlocks: compact,
    named: namedEnds(unlocks),
    games: facts.games,
    gamesPlayed: facts.played,
    gamesNew: facts.fresh,
    completed,
    rarest: mergeRarest(sources.map(rarest)),
    hoursSince: input.hoursSince,
    ...(platforms.ra && { ra: raBlock(of('ra'), rarest('ra')) }),
    ...(platforms.steam && { steam: steamBlock(of('steam'), rarest('steam'), platforms.steam.avgRarity ?? null, platforms.steam.completed.length) }),
    ...(platforms.psn && { psn: psnBlock(of('psn'), rarest('psn')) }),
    ...(sources.includes('xbox') && { xbox: xboxBlock(of('xbox')) }),
    points,
    figures: wrapFigures(year, compact, completed, points.total, input.psnVerified),
    comparisons: {},
  }
}
