const HOUR = 3600

/** The first zone to reach a new day is UTC+14, the last is UTC-12. */
const FIRST_ZONE = 14
const LAST_ZONE = 12

export type WrapPass = 1 | 2

const seconds = (year: number, month: number, day: number, hour = 0) => Date.UTC(year, month, day, hour) / 1000

/** The earliest instant any zone's 1 January starts (unix seconds). The page trims to its own zone. */
export function wrapFrom(year: number): number {
  return seconds(year, 0, 1) - FIRST_ZONE * HOUR
}

/**
 * Where a pass cuts the unlocks: 25 December 00:00 in UTC+14 (pass 1), in UTC-12 (pass 2). A preview (pass 0) cuts
 * at `now`, never past pass 2's cut.
 */
export function wrapCut(year: number, pass: WrapPass | 0, now = Date.now()): number {
  if (pass === 0) return Math.min(Math.floor(now / 1000), wrapCut(year, 2))
  return seconds(year, 11, 25) + (pass === 1 ? -FIRST_ZONE : LAST_ZONE) * HOUR
}

/** When each pass may run: pass 1 from 24 December 10:00 UTC, pass 2 from 25 December 12:00 UTC, each until the next (pass 2 for two days). */
export function passWindow(year: number, pass: WrapPass): { start: number; end: number } {
  return pass === 1
    ? { start: wrapCut(year, 1), end: wrapCut(year, 2) }
    : { start: wrapCut(year, 2), end: seconds(year, 11, 27) }
}

/** The pass whose window holds `nowMs`, or null outside both. */
export function activePass(nowMs: number, year: number): WrapPass | null {
  const now = nowMs / 1000
  for (const pass of [1, 2] as const) {
    const { start, end } = passWindow(year, pass)
    if (now >= start && now < end) return pass
  }
  return null
}

/** The comparisons' UTC year: 1 January to the end of 24 December, in UTC. */
export function utcYearRange(year: number): { from: number; to: number } {
  return { from: seconds(year, 0, 1), to: seconds(year, 11, 25) }
}
