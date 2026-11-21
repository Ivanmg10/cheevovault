import { buildWrap } from '@/lib/wrapBuild'
import { nextWrapPlayer, saveWrapSnapshot, writeComparisons } from '@/lib/wrapStore'
import type { WrapPass } from '@/utils/wrapWindow'

/** Time kept back before the deadline: one player's build (a year of RA reads) must still fit. */
const PER_PLAYER_MS = 15_000

export type WrapRun = {
  year: number
  pass: WrapPass
  built: number
  /** Players with nothing the wrap could read this time (tried again by the next run). */
  skipped: number
  /** True when the run stopped for time with players still waiting. */
  remaining: boolean
  /** Snapshots the comparisons covered; null while players are still waiting. */
  compared: number | null
}

/** Builds and keeps one player's snapshot; false when there was nothing to keep (or it was already seen). */
export async function buildAndSave(userId: number, year: number, pass: WrapPass, now = Date.now()): Promise<boolean> {
  const snapshot = await buildWrap(userId, year, pass, now)
  return snapshot ? saveWrapSnapshot(userId, snapshot) : false
}

/**
 * One resumable run of a pass: the players without a current snapshot, one at a time, until none are left or the
 * time is nearly up; then, with none left, the comparisons. A player who fails is logged and left for the next run.
 */
export async function runWrapPass(year: number, pass: WrapPass, deadline: number): Promise<WrapRun> {
  const tried: number[] = []
  const run: WrapRun = { year, pass, built: 0, skipped: 0, remaining: false, compared: null }
  for (;;) {
    const id = await nextWrapPlayer(year, pass, tried)
    if (id === null) break
    if (Date.now() > deadline - PER_PLAYER_MS) {
      run.remaining = true
      return run
    }
    tried.push(id)
    try {
      if (await buildAndSave(id, year, pass)) run.built++
      else run.skipped++
    } catch (err) {
      run.skipped++
      console.error('[wrapJob] player', id, err)
    }
  }
  run.compared = await writeComparisons(year)
  return run
}
