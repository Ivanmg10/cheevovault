import { utcDay } from '@/utils/dates'
import { utcYearRange } from '@/utils/wrapWindow'
import type { WrapCompleted, WrapFigures, WrapUnlock } from '@/types/wrap'

const DAY_MS = 86_400_000

/** The longest run of consecutive UTC days among the unix-second times (0 without any). */
export function longestUtcStreak(times: number[]): number {
  const days = [...new Set(times.map((t) => utcDay(t * 1000)))].sort()
  let best = 0
  let run = 0
  let prev = NaN
  for (const day of days) {
    const ms = Date.parse(`${day}T00:00:00Z`)
    run = ms - prev === DAY_MS ? run + 1 : 1
    best = Math.max(best, run)
    prev = ms
  }
  return best
}

/**
 * What compares players, on UTC days and only from what the rankings count: no Xbox, and PSN only while the
 * account is verified (`vaultGate`). Inside 1 January to 24 December, UTC.
 */
export function wrapFigures(year: number, unlocks: WrapUnlock[], completed: WrapCompleted[], points: number, psnVerified: boolean): WrapFigures {
  const { from, to } = utcYearRange(year)
  const counts = (source: string) => source !== 'xbox' && (source !== 'psn' || psnVerified)
  const times = unlocks.filter(([t, source]) => t >= from && t < to && counts(source)).map(([t]) => t)
  const done = completed.filter((c) => {
    const t = Date.parse(c.at) / 1000
    return counts(c.source) && t >= from && t < to
  })
  return { achievements: times.length, completed: done.length, streak: longestUtcStreak(times), points }
}
