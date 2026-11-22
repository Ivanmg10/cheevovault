import type { GameSource } from '@/types/game'
import type { TrophyCounts } from '@/types/psn'

/**
 * The annual wrap's snapshot (#172, docs/wrap-plan.md): what one player's year looked like, built ahead by a job and
 * kept in `wrap_snapshots.data` (migrations/051). The page reads only this, never a platform.
 *
 * Nothing private is in it: no username, ids or keys, and nothing from "achievements to get". A change to this shape
 * bumps `WRAP_VERSION`: the page refuses an older one and the job rebuilds it.
 */
export const WRAP_VERSION = 2

/** A unlock, compact: unix seconds (UTC), platform, the platform's game id, the platform's achievement key. Days are derived in the reader's zone. */
export type WrapUnlock = [t: number, source: GameSource, gameId: number, key: string]

/** An achievement's own name and badge, kept for the first and last unlocks of the window (`WrapSnapshot.named`). */
export type WrapNamed = { title: string; badge: string | null }

export type WrapSnapshotPass = 0 | 1 | 2

export type WrapGame = {
  source: GameSource
  id: number
  title: string
  console: string | null
  art: string | null
  /** Unlocks of the year. */
  unlocks: number
  /** Minutes played in the year (`playtime_days`); null when no hours are kept for it (no rows yet; RA's come from #227). */
  minutes: number | null
  /** No unlock of this game before the year. */
  isNew: boolean
}

export type WrapCompletionKind = 'mastery' | 'completion' | 'platinum' | 'perfect'

/** A game finished in the year, dated by the one rule per platform (`utils/completionDates.ts`). */
export type WrapCompleted = {
  source: GameSource
  id: number
  title: string
  console: string | null
  art: string | null
  /** ISO. */
  at: string
  kind: WrapCompletionKind
}

/** An achievement picked for how few players have it. `rarity` is the percentage of players, 0 to 100. */
export type WrapRare = {
  source: GameSource
  gameId: number
  gameTitle: string
  title: string
  badge: string | null
  rarity: number
  t: number
}

export type WrapRaBlock = {
  unlocks: number
  hardcore: number
  softcore: number
  /** Points of the year's hardcore unlocks. */
  points: number
  /** True points (RA's weighted score) of the same unlocks: only hardcore earns them. */
  truePoints: number
  /** RetroRatio: true points over points, null without points. */
  retroRatio: number | null
  mostValuable: (Omit<WrapRare, 'rarity'> & { points: number }) | null
  consoles: { name: string; games: number; unlocks: number }[]
  rarest: WrapRare[]
}

export type WrapSteamBlock = {
  unlocks: number
  games: number
  rarest: WrapRare[]
  /** Average share of players (0 to 100) over the year's unlocks whose share is known (the busiest games); null when none is. */
  avgRarity: number | null
  /** Games made perfect in the year. */
  perfect: number
}

export type WrapPsnBlock = {
  unlocks: number
  games: number
  grades: TrophyCounts
  ps4: { games: number; unlocks: number }
  ps5: { games: number; unlocks: number }
  rarest: WrapRare[]
}

export type WrapXboxBlock = { unlocks: number; games: number }

/** Figures that compare people, counted on UTC days and only from what the rankings count (verified PSN, no Xbox). */
export type WrapFigures = { achievements: number; completed: number; streak: number; points: number }

export type WrapFigure = keyof WrapFigures

/** "More than `percent` % of the `players` who have it", filled by the comparisons step. */
export type WrapComparison = { value: number; percent: number; players: number }

export type WrapComparisons = Partial<Record<WrapFigure, WrapComparison>>

export type WrapSnapshot = {
  version: typeof WRAP_VERSION
  year: number
  /** 1: built at 24 December 10:00 UTC; 2: rebuilt after the last zone reached the 25th; 0: a preview built on request, cut at that moment (never kept over a real one). */
  pass: WrapSnapshotPass
  builtAt: string
  /** Unix seconds: the first and last instants the unlocks cover. The page trims them to its own zone's year. */
  from: number
  cut: number
  /** Joined this year: the intro says "your first wrap". */
  joinedThisYear: boolean
  /** Platforms in the snapshot, and those that could not be read (left out, logged). */
  platforms: GameSource[]
  failed: GameSource[]
  unlocks: WrapUnlock[]
  /** Titles and badges of the first and last five unlocks, keyed `unlockName(unlock)`: the page picks its own first and last after trimming to its zone. */
  named: Record<string, WrapNamed>
  games: WrapGame[]
  gamesPlayed: number
  gamesNew: number
  completed: WrapCompleted[]
  /** The rarest of the year across platforms, rarest first. */
  rarest: WrapRare[]
  /** The date (YYYY-MM-DD, UTC) of the first hours row kept, so the page can say "since 21 November"; null without any. */
  hoursSince: string | null
  ra?: WrapRaBlock
  steam?: WrapSteamBlock
  psn?: WrapPsnBlock
  xbox?: WrapXboxBlock
  /** Vault Points of the year, in total, per platform and per month (index 0 is January). */
  points: { total: number; bySource: Partial<Record<GameSource, number>>; months: number[] }
  figures: WrapFigures
  comparisons: WrapComparisons
}
