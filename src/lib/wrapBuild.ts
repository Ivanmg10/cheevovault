import { loadHidden, loadHours, loadPeriods, loadScore, loadWrapUser, psnMinutes, raMinutes, type ScoreRead, type WrapUser } from '@/lib/wrapInputs'
import { raCredentials, raRarest, readRa } from '@/lib/wrapRa'
import { readSteam, steamNamedEnds, steamRarity } from '@/lib/wrapSteam'
import { psnRarest, readPsn, type PsnYear } from '@/lib/wrapPsn'
import { steamAssetUrl } from '@/lib/steamAssets'
import { readXbox } from '@/lib/wrapXbox'
import { utcDay } from '@/utils/dates'
import { gameKey } from '@/utils/gameRef'
import { canUseXbox } from '@/utils/xboxAccess'
import { assembleWrap, visibleRead, type Hidden, type PlatformRead } from '@/utils/wrapAssemble'
import { wrapCut, wrapFrom } from '@/utils/wrapWindow'
import type { GameMeta } from '@/utils/wrapGames'
import type { GameSource } from '@/types/game'
import type { WrapSnapshot, WrapSnapshotPass } from '@/types/wrap'

/** Every platform the player had linked could not be read: nothing worth keeping, the job tries this player again later. */
export class WrapUnavailable extends Error {
  constructor(readonly failed: GameSource[]) {
    super(`wrap: ${failed.join(', ')} unavailable`)
  }
}

type Window = { from: number; cut: number }
type Ctx = { user: WrapUser; window: Window; hidden: Hidden; score: ScoreRead }

/** One platform's year, filtered to what the player shows; PSN also hands back what its hours need. */
type Read = { read: PlatformRead; psn?: PsnYear }

/** The platforms the player has linked, each with its own read: a failing one is left out of the snapshot and logged. */
function readers(c: Ctx): [GameSource, () => Promise<Read>][] {
  const { user, window, hidden, score } = c
  const list: [GameSource, () => Promise<Read>][] = []
  const creds = raCredentials(user)
  if (creds) {
    list.push(['ra', async () => {
      const read = visibleRead('ra', await readRa(String(user.id), creds), window, hidden)
      return { read: { ...read, rarest: await raRarest(creds, read.unlocks) } }
    }])
  }
  if (user.steamid) {
    const steamid = user.steamid
    list.push(['steam', async () => {
      const read = visibleRead('steam', await readSteam(String(user.id), steamid, score.steam, window), window, hidden)
      const [{ rarest, avgRarity }, unlocks] = await Promise.all([steamRarity(read.unlocks), steamNamedEnds(read.unlocks)])
      return { read: { ...read, unlocks, rarest, avgRarity } }
    }])
  }
  if (user.psnaccountid) {
    const accountId = user.psnaccountid
    list.push(['psn', async () => {
      const year = await readPsn(accountId, window)
      const read = visibleRead('psn', year.read, window, hidden)
      return { read: { ...read, rarest: psnRarest(read.unlocks) }, psn: year }
    }])
  }
  if (user.xboxxuid && canUseXbox(user.admin)) {
    const xuid = user.xboxxuid
    list.push(['xbox', async () => ({ read: visibleRead('xbox', await readXbox(String(user.id), xuid, 'en'), window, hidden) })])
  }
  return list
}

/**
 * One player's snapshot of `year` as of `pass`'s cut (pass 0, a preview, cuts at `now`). Null when the player has nothing linked. A platform that
 * fails is left out (named in `failed`, logged) and the snapshot still builds; only when every linked platform
 * fails does it throw `WrapUnavailable`. Reads the player's own RA key, the stored Steam and PSN data and the score
 * tables; PSN never calls Sony.
 */
export async function buildWrap(userId: number, year: number, pass: WrapSnapshotPass, now = Date.now()): Promise<WrapSnapshot | null> {
  const user = await loadWrapUser(userId)
  if (!user) return null
  const window = { from: wrapFrom(year), cut: wrapCut(year, pass, now) }
  const [hidden, score, hours, periods] = await Promise.all([loadHidden(user), loadScore(userId, window.from), loadHours(userId, year, window.cut), loadPeriods(userId, year, canUseXbox(user.admin))])
  const wanted = readers({ user, window, hidden, score })
  if (wanted.length === 0) return null

  const settled = await Promise.allSettled(wanted.map(([, read]) => read()))
  const platforms: Partial<Record<GameSource, PlatformRead>> = {}
  const failed: GameSource[] = []
  let psn: PsnYear | undefined
  settled.forEach((result, i) => {
    const source = wanted[i][0]
    if (result.status === 'fulfilled') {
      platforms[source] = result.value.read
      psn = result.value.psn ?? psn
    } else {
      failed.push(source)
      console.error(`[wrap] ${source}`, userId, result.reason)
    }
  })
  if (failed.length === wanted.length) throw new WrapUnavailable(failed)

  const toDay = utcDay(window.cut * 1000 - 1)
  const minutes = new Map<string, number>([...hours.minutes].map(([id, m]) => [gameKey('steam', Number(id)), m]))
  for (const [key, m] of raMinutes(hours, year, toDay)) minutes.set(key, m)
  if (psn) for (const [key, m] of psnMinutes(hours, year, toDay, psn.playedAs)) minutes.set(key, m)
  const meta = new Map<string, GameMeta>((psn?.meta ?? []).map((m) => [gameKey(m.source, m.id), m]))
  for (const g of score.steam) meta.set(gameKey('steam', g.id), { source: 'steam', id: g.id, title: g.title, console: null, art: steamAssetUrl(g.id, 'cover') })

  return assembleWrap({
    year, pass, now, admin: user.admin, platforms, failed, minutes, meta,
    // A newcomer: nothing the score holds was played before the year (the users table keeps no sign-up date).
    joinedThisYear: score.known.size > 0 && score.before.size === 0,
    known: score.known, before: score.before, hoursSince: hours.since, periods, psnVerified: user.psnVerified,
  })
}
