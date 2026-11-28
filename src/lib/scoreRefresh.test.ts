jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn(), connect: jest.fn() } }))
jest.mock('@/lib/raClient', () => ({ getGameInfoAndUserProgress: jest.fn(), getUserCompletionProgress: jest.fn() }))
jest.mock('@/lib/playtimeDays', () => ({ recordPlaytime: jest.fn(async () => {}) }))
jest.mock('@/lib/gameRelease', () => ({ recordReleases: jest.fn(async () => {}), recordSteamReleases: jest.fn(async () => 0) }))
jest.mock('@/lib/steamClient', () => ({ getOwnedGames: jest.fn() }))
jest.mock('@/lib/steamCache', () => ({
  withSteamCache: jest.fn((_k: string, _t: number, f: () => unknown) => f()),
  readCache: jest.fn(),
  writeCache: jest.fn(),
}))
jest.mock('@/lib/steamProgress', () => ({
  fetchPlayerAchievements: jest.fn(),
  isNoStats: () => false,
  loadGlobalPct: jest.fn(async () => new Map()),
  withLastPlayed: jest.fn(async (_auth: unknown, data: unknown) => data),
}))
jest.mock('@/lib/rankings', () => ({ vaultTotals: jest.fn() }))
jest.mock('@/lib/upstreamCount', () => ({ steamBudgetLow: jest.fn(async () => false) }))
jest.mock('@/lib/psnStore', () => ({ loadPsnPlayer: jest.fn(), loadPsnGames: jest.fn(), loadPsnGameTrophies: jest.fn() }))
jest.mock('@/lib/xboxClient', () => {
  class XboxError extends Error {
    kind: string
    constructor(kind: string, message: string) {
      super(message)
      this.kind = kind
    }
  }
  return { XboxError, xboxLibrary: jest.fn(), xboxGameAchievements: jest.fn() }
})

import pool from '@/lib/db'
import { readCache, writeCache } from '@/lib/steamCache'
import { vaultTotals } from '@/lib/rankings'
import { PsnError, PsnSyncing } from '@/lib/psnErrors'
import { loadPsnGames, loadPsnGameTrophies, loadPsnPlayer } from '@/lib/psnStore'
import { XboxError, xboxGameAchievements, xboxLibrary } from '@/lib/xboxClient'
import { xboxGameFixture } from '@/test-utils/xboxFixtures'
import { getGameInfoAndUserProgress, getUserCompletionProgress } from '@/lib/raClient'
import { getOwnedGames } from '@/lib/steamClient'
import { recordPlaytime } from '@/lib/playtimeDays'
import { recordReleases, recordSteamReleases } from '@/lib/gameRelease'
import { fetchPlayerAchievements, withLastPlayed } from '@/lib/steamProgress'
import { RULES_VERSION } from '@/utils/vaultScore'
import { classifyFailure, continueFill, onPlatformLinked, PACE, rarityPending, refreshScore, refreshScoreIfStale, runScorePass } from './scoreRefresh'

const query = pool.query as jest.Mock
const client = { query: jest.fn(), release: jest.fn() }

const counts = (b: number) => ({ bronze: b, silver: 0, gold: 0, platinum: 0 })
const game = (id: number, consoleName: string, lastTrophyAt: string) => ({
  id, title: `Game ${id}`, consoleName, lastTrophyAt, earned: counts(2), defined: counts(4), titleId: `NPWR${id}`, service: 'trophy2',
})
const trophy = (earned: boolean, rarity: number) => ({ id: 1, name: '', detail: '', iconUrl: null, type: 'bronze', groupId: 'default', hidden: false, earned, earnedAt: earned ? '2026-10-20T10:00:00Z' : null, rarity })
type Game = ReturnType<typeof game>
/** The stored PSN snapshot (#179): the games, each with its trophies stored for its last trophy. */
const psnTitlesCore = { mockResolvedValue: (games: Game[]) => (loadPsnGames as jest.Mock).mockResolvedValue(games.map((g) => ({ game: g, trophiesAt: g.lastTrophyAt, completedAt: null }))) }
const psnGameTrophies = loadPsnGameTrophies as jest.Mock
const storedTrophies = (trophies: unknown[]) => psnGameTrophies.mockResolvedValue({ trophies, groups: [], languages: ['en-US'], trophiesAt: 'k' })
const user = (over: Record<string, unknown>) => ({ id: 7, rausername: null, raid: null, steamid: null, psnaccountid: null, xboxxuid: null, preferences: {}, ...over })

let stored: Record<string, unknown>[]
let writes: { game_id: number; provisional: boolean; points: number; unlocks: [number, number][]; rarest: number | null; hardness: number | null }[]
let kept: number[] | null
let userRow: Record<string, unknown>
/** Null: the hours query fails (migration 052 not applied). */
let raHoursKept: string[] | null

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  stored = [
    { game_id: '2', account: 'acc', title: 'Game 2', points: 300, change_key: 'k2', rules_version: RULES_VERSION, provisional: false, flag: null, rarest: 5 },
    { game_id: '9', account: 'acc', title: 'Gone', points: 100, change_key: 'k9', rules_version: RULES_VERSION, provisional: false, flag: null, rarest: 5 },
  ]
  writes = []
  kept = null
  raHoursKept = []
  userRow = user({ psnaccountid: 'acc', preferences: { 'hidden-consoles:psn': '["PS3"]' } })
  ;(pool.connect as jest.Mock).mockResolvedValue(client)
  client.query.mockResolvedValue({ rows: [] })
  ;(loadPsnPlayer as jest.Mock).mockResolvedValue({ state: 'ok', titlesAt: 1 })
  ;(vaultTotals as jest.Mock).mockResolvedValue(new Map([[7, 1234]]))
  query.mockImplementation(async (sql: string, params: unknown[]) => {
    if (sql.includes('FROM users WHERE id')) return { rows: [userRow] }
    if (sql.includes('FROM playtime_days')) {
      if (raHoursKept === null) throw new Error('relation playtime_days check failed')
      return { rows: raHoursKept.map((game_key) => ({ game_key })) }
    }
    if (sql.includes('SELECT source, game_id FROM hidden_games')) return { rows: [{ source: 'psn', game_id: 3 }] }
    if (sql.includes('SELECT game_id, account')) return { rows: stored }
    if (sql.includes('INSERT INTO score_games')) {
      writes = JSON.parse(params[4] as string)
      return { rowCount: writes.length }
    }
    if (sql.includes('AND source = $2 AND NOT (game_id')) {
      kept = params[2] as number[]
      return { rowCount: 1 }
    }
    if (sql.includes('UPDATE users SET score_refreshed_at')) return { rowCount: 1 }
    return { rows: [], rowCount: 0 }
  })
  psnTitlesCore.mockResolvedValue([game(1, 'PS5', 'k1-new'), game(2, 'PS4', 'k2'), game(3, 'PS5', 'k3'), game(4, 'PS3', 'k4')])
  storedTrophies([trophy(true, 60), trophy(true, 30), trophy(false, 5), trophy(false, 2), trophy(false, 1)])
})

describe('the rarest earned achievement and the release years (#171)', () => {
  const noRarity = { ...trophy(true, 0), rarity: null }

  it('writes the lowest rarity among the earned achievements of a game it reads', async () => {
    await refreshScore(7, Date.now() + 10_000)
    // Game 1 moved: it earned a 60 % and a 30 % one, and the unearned ones do not count.
    expect(writes).toEqual([expect.objectContaining({ game_id: 1, rarest: 30 })])
  })

  it('writes its hardness with it: the rarest earned (30 %) against the commonest of the game (60 %), the points rule', async () => {
    await refreshScore(7, Date.now() + 10_000)
    expect(writes[0].hardness).toBeCloseTo(Math.log10(2))
  })

  it('a game read with no rarity known stores the sentinel, not NULL', async () => {
    storedTrophies([noRarity])
    await refreshScore(7, Date.now() + 10_000)
    expect(writes[0].rarest).toBe(-1)
    expect(writes[0].hardness).toBe(-1)
  })

  it('a stand-in from the list has no rarity yet (NULL)', async () => {
    stored = []
    await refreshScore(7, Date.now() - 1)
    expect(writes.length).toBeGreaterThan(0)
    expect(writes.every((w) => w.provisional && w.rarest === null && w.hardness === null)).toBe(true)
  })

  it('a current game scored before migration 053 (NULL) is read once more, and a game with the sentinel is not', async () => {
    stored[0].rarest = null
    await refreshScore(7, Date.now() + 10_000)
    expect(writes.map((w) => w.game_id).sort()).toEqual([1, 2])
    stored[0].rarest = -1
    writes = []
    await refreshScore(7, Date.now() + 10_000)
    expect(writes.map((w) => w.game_id)).toEqual([1])
  })

  it('the pending rule is only about NULL: a stored 0 or -1 is a settled answer', () => {
    expect(rarityPending({ rarest: null })).toBe(true)
    expect(rarityPending({ rarest: -1 })).toBe(false)
    expect(rarityPending({ rarest: 0.4 })).toBe(false)
  })

  it('a finished game with a rarity but no hardness (scored before migration 054) rides the same pending, once', () => {
    expect(rarityPending({ rarest: 5, hardness: null, finished: true })).toBe(true)
    expect(rarityPending({ rarest: 5, hardness: 0.3, finished: true })).toBe(false)
    // No rarity at all was marked by the migration itself; an unfinished game is filled by its next read.
    expect(rarityPending({ rarest: -1, hardness: -1, finished: true })).toBe(false)
    expect(rarityPending({ rarest: 5, hardness: null, finished: false })).toBe(false)
  })

  it('a current finished game with no hardness is read once more, and then is current', async () => {
    stored[0].hardness = null
    stored[0].finished = true
    await refreshScore(7, Date.now() + 10_000)
    expect(writes.map((w) => w.game_id).sort()).toEqual([1, 2])
    stored[0].hardness = 0.3
    writes = []
    await refreshScore(7, Date.now() + 10_000)
    expect(writes.map((w) => w.game_id)).toEqual([1])
  })

  describe('RA', () => {
    beforeEach(() => {
      userRow = user({ rausername: 'ivan', raid: 'key' })
      stored = []
      ;(getUserCompletionProgress as jest.Mock).mockResolvedValue({ Total: 1, Results: [{ GameID: 5, Title: 'Zelda', ConsoleName: 'NES', MaxPossible: 2, NumAwarded: 1, NumAwardedHardcore: 1, MostRecentAwardedDate: '2026-10-20' }] })
    })
    const ach = (id: number, awards: number, earned: boolean) => ({ ID: id, Points: 5, NumAwarded: awards, DateEarnedHardcore: earned ? '2026-10-20 10:00:00' : undefined })

    it('takes the rarity among everyone who loaded the game, of the earned ones only', async () => {
      ;(getGameInfoAndUserProgress as jest.Mock).mockResolvedValue({ NumDistinctPlayers: 200, Released: 'March 1998', Achievements: { 1: ach(1, 100, true), 2: ach(2, 2, false) } })
      await refreshScore(7, Date.now() + 10_000)
      expect(writes[0].rarest).toBe(50)
    })

    it('records the release year of each game it reads', async () => {
      ;(getGameInfoAndUserProgress as jest.Mock).mockResolvedValue({ NumDistinctPlayers: 200, Released: '1998-03-05', Achievements: {} })
      await refreshScore(7, Date.now() + 10_000)
      expect(recordReleases).toHaveBeenCalledWith('ra', [{ gameId: 5, year: 1998 }])
    })

    it('a game RA gives no date for is recorded as unknown, and an empty answer records nothing', async () => {
      ;(getGameInfoAndUserProgress as jest.Mock).mockResolvedValue({ NumDistinctPlayers: 200, Released: null, Achievements: {} })
      await refreshScore(7, Date.now() + 10_000)
      expect(recordReleases).toHaveBeenCalledWith('ra', [{ gameId: 5, year: null }])
      ;(recordReleases as jest.Mock).mockClear()
      ;(getGameInfoAndUserProgress as jest.Mock).mockResolvedValue(null)
      await refreshScore(7, Date.now() + 10_000)
      expect(recordReleases).not.toHaveBeenCalled()
    })
  })

  describe('Steam', () => {
    beforeEach(() => {
      userRow = user({ steamid: 's1' })
      process.env.STEAM_API_KEY = 'key'
      stored = []
      ;(getOwnedGames as jest.Mock).mockResolvedValue({ response: { game_count: 1, games: [{ appid: 1, name: 'Portal', playtime_forever: 5, has_community_visible_stats: true }] } })
    })
    afterEach(() => delete process.env.STEAM_API_KEY)

    it('runs the bounded store step after the games are written, with the pass deadline', async () => {
      ;(fetchPlayerAchievements as jest.Mock).mockResolvedValue([])
      const deadline = Date.now() + 10_000
      await refreshScore(7, deadline)
      expect(recordSteamReleases).toHaveBeenCalledWith(7, deadline)
    })

    it('is not run for another platform', async () => {
      userRow = user({ psnaccountid: 'acc' })
      await refreshScore(7, Date.now() + 10_000)
      expect(recordSteamReleases).not.toHaveBeenCalled()
    })
  })
})

describe('refreshScore', () => {
  it('reads only what moved, leaves out hidden games and consoles, and drops what left', async () => {
    const reports: unknown[] = []
    const result = await refreshScore(7, Date.now() + 10_000, (source, p) => reports.push([source, p]))
    // Game 1 moved; game 2 is as it was scored; 3 is hidden, 4 is on an unticked console.
    expect(psnGameTrophies).toHaveBeenCalledTimes(1)
    expect(writes.map((w) => [w.game_id, w.provisional])).toEqual([[1, false]])
    expect([...(kept ?? [])].sort()).toEqual([1, 2])
    expect(result).toEqual({ complete: true, platforms: { psn: { read: 2, total: 2, state: 'done' } } })
    expect(reports[0]).toEqual(['psn', { read: 1, total: 2, state: 'reading' }])
    expect(client.query).toHaveBeenCalledWith('COMMIT')
  })

  it('keeps the PSN completion bonus on the old platinum day when a later DLC sync lands', async () => {
    stored = []
    psnTitlesCore.mockResolvedValue([game(1, 'PS5', '2026-03-01T00:00:00Z')])
    storedTrophies([
      { ...trophy(true, 2), type: 'platinum', groupId: 'default', earnedAt: '2021-05-10T10:00:00Z' },
      { ...trophy(true, 30), id: 2, groupId: '001', earnedAt: '2026-03-01T00:00:00Z' },
    ])

    await refreshScore(7, Date.now() + 10_000)
    const times = writes[0].unlocks.map(([time]) => time)
    expect(times).toContain(Math.floor(Date.parse('2021-05-10T00:00:00Z') / 1000))
    expect(times).toContain(Math.floor(Date.parse('2026-03-01T00:00:00Z') / 1000))
  })

  it('keeps hidden score rows so unhide restores their aggregates without an upstream read', async () => {
    stored.push({ game_id: '3', account: 'acc', title: 'Game 3', points: 200, change_key: 'k3', rules_version: RULES_VERSION, provisional: false, flag: null })
    await refreshScore(7, Date.now() + 10_000)
    expect([...(kept ?? [])].sort()).toEqual([1, 2, 3])
  })

  it('out of time, a moved game stands in from the list and the fill is unfinished', async () => {
    stored = []
    const result = await refreshScore(7, Date.now() - 1)
    expect(psnGameTrophies).not.toHaveBeenCalled()
    expect(writes.map((w) => [w.game_id, w.provisional]).sort()).toEqual([[1, true], [2, true]])
    expect(result.complete).toBe(false)
    expect(result.platforms.psn).toEqual({ read: 0, total: 2, state: 'reading' })
  })

  it('a private platform keeps its scores and settles as an error to show', async () => {
    ;(loadPsnPlayer as jest.Mock).mockResolvedValue({ state: 'private', titlesAt: 1 })
    const result = await refreshScore(7, Date.now() + 10_000)
    expect(writes).toEqual([])
    expect(kept).toBeNull()
    expect(result).toEqual({ complete: true, platforms: { psn: { read: 0, total: 0, state: 'error', error: 'private' } } })
  })

  it('PSN at its pace (100 games a pass) from the stored trophies; a game not stored yet stops the pass as still reading', async () => {
    stored = []
    userRow = user({ psnaccountid: 'acc' })
    psnTitlesCore.mockResolvedValue(Array.from({ length: 130 }, (_, i) => game(100 + i, 'PS5', `k${i}`)))
    let result = await refreshScore(7, Date.now() + 10_000)
    expect(psnGameTrophies).toHaveBeenCalledTimes(100)
    expect(psnGameTrophies).toHaveBeenCalledWith('acc', 'NPWR199', 'en-US')
    expect(result.platforms.psn).toMatchObject({ read: 100, total: 130, state: 'reading' })

    psnGameTrophies.mockClear().mockResolvedValue(null)
    result = await refreshScore(7, Date.now() + 10_000)
    // Two workers each find a game not stored yet, then stop: the sync is still reading it.
    expect(psnGameTrophies.mock.calls.length).toBeLessThanOrEqual(2)
    expect(result.platforms.psn).toMatchObject({ state: 'reading', error: 'busy' })
    expect(result.complete).toBe(false)
  })

  it('PSN not synced yet: the fill waits for it, nothing is lost', async () => {
    ;(loadPsnPlayer as jest.Mock).mockResolvedValue(null)
    const result = await refreshScore(7, Date.now() + 10_000)
    expect(psnGameTrophies).not.toHaveBeenCalled()
    expect(writes).toEqual([])
    expect(result.platforms.psn).toMatchObject({ state: 'reading', error: 'busy' })
  })

  it('a game whose trophies were never stored is keyed apart, so it is scored once the sync stores them', async () => {
    stored = []
    ;(loadPsnGames as jest.Mock).mockResolvedValue([{ game: game(1, 'PS5', 'k1'), trophiesAt: null, completedAt: null }])
    await refreshScore(7, Date.now() + 10_000)
    expect(psnGameTrophies).not.toHaveBeenCalled()
    expect(writes.map((w) => [w.game_id, w.provisional])).toEqual([[1, true]])
  })

  it('Steam reads eight games at once, never more', async () => {
    stored = []
    userRow = user({ steamid: 's1' })
    process.env.STEAM_API_KEY = 'key'
    ;(getOwnedGames as jest.Mock).mockResolvedValue({ response: { games: Array.from({ length: 20 }, (_, i) => ({ appid: i + 1, name: `G${i}`, playtime_forever: 5, rtime_last_played: 1_760_000_000 })) } })
    let inFlight = 0
    let peak = 0
    ;(fetchPlayerAchievements as jest.Mock).mockImplementation(async () => {
      inFlight++
      peak = Math.max(peak, inFlight)
      await new Promise((r) => setTimeout(r, 5))
      inFlight--
      return [{ apiname: 'A', achieved: 1, unlocktime: 1_760_000_000 }]
    })
    const result = await refreshScore(7, Date.now() + 10_000)
    expect(peak).toBe(8)
    expect(result.platforms.steam).toEqual({ read: 20, total: 20, state: 'done' })
    delete process.env.STEAM_API_KEY
  })

  it('a game the platform will not answer for is skipped, and does not hold the fill up', async () => {
    stored = []
    userRow = user({ steamid: 's1' })
    process.env.STEAM_API_KEY = 'key'
    ;(getOwnedGames as jest.Mock).mockResolvedValue({ response: { games: Array.from({ length: 6 }, (_, i) => ({ appid: i + 1, name: `G${i}`, playtime_forever: 5 })) } })
    ;(fetchPlayerAchievements as jest.Mock).mockImplementation(async (_auth: unknown, appId: number) => {
      if (appId === 2) throw Object.assign(new Error('Steam 500'), { status: 500 })
      return [{ apiname: 'A', achieved: 1, unlocktime: 1_760_000_000 }]
    })
    const result = await refreshScore(7, Date.now() + 10_000)
    expect(result.platforms.steam).toEqual({ read: 5, total: 6, skipped: 1, state: 'done' })
    expect(result.complete).toBe(true)

    // Every read failing is the platform down, not a few odd games.
    ;(fetchPlayerAchievements as jest.Mock).mockRejectedValue(Object.assign(new Error('Steam 500'), { status: 500 }))
    expect((await refreshScore(7, Date.now() + 10_000)).platforms.steam).toMatchObject({ state: 'error', error: 'unavailable' })
    delete process.env.STEAM_API_KEY
  })

  it('a Steam game moves with its minutes, though Steam sends no date (#113)', async () => {
    userRow = user({ steamid: 's1' })
    process.env.STEAM_API_KEY = 'key'
    const row = (id: number, key: string) => ({ game_id: String(id), account: 's1', title: `G${id}`, points: 10, change_key: key, rules_version: RULES_VERSION, provisional: false, flag: null })
    // Scored before the fix: an empty key for every game of an account that is not the key's owner.
    stored = [row(1, '1874:0'), row(2, '')]
    ;(getOwnedGames as jest.Mock).mockResolvedValue({ response: { game_count: 3, games: [
      { appid: 1, name: 'Portal 2', playtime_forever: 1874, has_community_visible_stats: true },
      { appid: 2, name: 'Hades', playtime_forever: 3410, playtime_2weeks: 95, has_community_visible_stats: true },
      { appid: 3, name: 'Terraria', playtime_forever: 610, has_community_visible_stats: true },
    ] } })
    ;(fetchPlayerAchievements as jest.Mock).mockResolvedValue([{ apiname: 'A', achieved: 1, unlocktime: 1_760_000_000 }])

    await refreshScore(7, Date.now() + 10_000)
    expect((fetchPlayerAchievements as jest.Mock).mock.calls.map(([, appId]) => appId).sort()).toEqual([2, 3])
    expect(writes.map((w) => w.game_id).sort()).toEqual([2, 3])
    // The library read keeps the hours seen, for the dates.
    expect(withLastPlayed).toHaveBeenCalledWith({ id: '7', steamid: 's1', apiKey: 'key' }, expect.anything())
    delete process.env.STEAM_API_KEY
  })

  it('a Steam library that reads as empty is a private profile', async () => {
    userRow = user({ steamid: 's1' })
    process.env.STEAM_API_KEY = 'key'
    ;(getOwnedGames as jest.Mock).mockResolvedValue({ response: {} })
    expect((await refreshScore(7, Date.now() + 10_000)).platforms.steam).toEqual({ read: 0, total: 0, state: 'error', error: 'private' })
    delete process.env.STEAM_API_KEY
  })

  it('RA games are read straight from RA, one at a time', async () => {
    userRow = user({ rausername: 'ivan', raid: 'key' })
    ;(getUserCompletionProgress as jest.Mock).mockResolvedValue({
      Total: 1,
      Results: [{ GameID: 5, Title: 'Zelda', ConsoleName: 'NES', MaxPossible: 2, NumAwarded: 2, NumAwardedHardcore: 1, MostRecentAwardedDate: '2026-10-20' }],
    })
    ;(getGameInfoAndUserProgress as jest.Mock).mockResolvedValue({
      NumDistinctPlayers: 100,
      Achievements: {
        1: { Points: 10, NumAwarded: 80, DateEarnedHardcore: '2026-10-19 10:00:00', DateEarned: '2026-10-19 10:00:00' },
        2: { Points: 10, NumAwarded: 20, DateEarned: '2026-10-20 10:00:00' },
      },
    })
    stored = []
    await refreshScore(7, Date.now() + 10_000)
    expect(getGameInfoAndUserProgress).toHaveBeenCalledWith('ivan', 'key', 5)
    expect(writes).toEqual([expect.objectContaining({ game_id: 5, provisional: false, completed: false })])
  })

  describe('RA hours (#227)', () => {
    const raGame = { GameID: 5, Title: 'Zelda', ConsoleName: 'NES', MaxPossible: 2, NumAwarded: 2, NumAwardedHardcore: 1, MostRecentAwardedDate: '2026-10-20' }
    const current = { game_id: '5', account: 'ivan', title: 'Zelda', points: 10, change_key: '2026-10-20', rules_version: RULES_VERSION, provisional: false, flag: null, rarest: 5 }

    beforeEach(() => {
      userRow = user({ rausername: 'ivan', raid: 'key' })
      stored = [current]
      ;(getUserCompletionProgress as jest.Mock).mockResolvedValue({ Total: 1, Results: [raGame] })
      ;(getGameInfoAndUserProgress as jest.Mock).mockResolvedValue({ NumDistinctPlayers: 100, UserTotalPlaytime: 7200, Achievements: {} })
    })

    it('records the hours of each game it reads, in minutes', async () => {
      stored = []
      await refreshScore(7, Date.now() + 10_000)
      expect(recordPlaytime).toHaveBeenCalledWith(7, 'ra', [{ gameKey: '5', minutes: 120 }])
    })

    it('records nothing when the answer has no play time', async () => {
      stored = []
      ;(getGameInfoAndUserProgress as jest.Mock).mockResolvedValue({ NumDistinctPlayers: 100, Achievements: {} })
      await refreshScore(7, Date.now() + 10_000)
      expect(recordPlaytime).not.toHaveBeenCalled()
    })

    it('reads once more a current game that has no hours kept (the backfill)', async () => {
      const result = await refreshScore(7, Date.now() + 10_000)
      expect(getGameInfoAndUserProgress).toHaveBeenCalledTimes(1)
      expect(recordPlaytime).toHaveBeenCalledWith(7, 'ra', [{ gameKey: '5', minutes: 120 }])
      expect(result.platforms.ra).toMatchObject({ read: 1, total: 1, state: 'done' })
    })

    it('does not read a current game that has its hours', async () => {
      raHoursKept = ['5']
      await refreshScore(7, Date.now() + 10_000)
      expect(getGameInfoAndUserProgress).not.toHaveBeenCalled()
    })

    it('a failing hours query does not re-read the library', async () => {
      raHoursKept = null
      await refreshScore(7, Date.now() + 10_000)
      expect(getGameInfoAndUserProgress).not.toHaveBeenCalled()
      expect(console.error).toHaveBeenCalledWith('[scoreRefresh] ra hours', 7, expect.any(Error))
    })

    it('a Steam game with no hours kept is not pending', async () => {
      userRow = user({ steamid: 's1' })
      process.env.STEAM_API_KEY = 'key'
      stored = [{ ...current, game_id: '1', account: 's1', change_key: '5:0' }]
      ;(getOwnedGames as jest.Mock).mockResolvedValue({ response: { game_count: 1, games: [{ appid: 1, name: 'Portal', playtime_forever: 5, has_community_visible_stats: true }] } })
      await refreshScore(7, Date.now() + 10_000)
      expect(fetchPlayerAchievements).not.toHaveBeenCalled()
      delete process.env.STEAM_API_KEY
    })
  })
})

test("Xbox's spent quota does not hold the fill up: its estimate stands (the ring stuck at 99 %)", async () => {
  userRow = user({ psnaccountid: 'acc', xboxxuid: 'xuid' })
  ;(xboxLibrary as jest.Mock).mockResolvedValue([xboxGameFixture({ id: 11 }), xboxGameFixture({ id: 12 })])
  ;(xboxGameAchievements as jest.Mock).mockRejectedValue(new XboxError('rate-limited', 'quota'))
  let result = await refreshScore(7, Date.now() + 10_000)
  expect(result.platforms.xbox).toMatchObject({ state: 'estimated', error: 'busy' })
  expect(result.complete).toBe(true)

  ;(xboxLibrary as jest.Mock).mockRejectedValue(new XboxError('rate-limited', 'quota'))
  result = await refreshScore(7, Date.now() + 10_000)
  expect(result.platforms.xbox).toMatchObject({ state: 'estimated', error: 'busy' })
  expect(result.complete).toBe(true)
})

test('Xbox score reads at most two changed games per pass', () => {
  expect(PACE.xbox).toMatchObject({ concurrency: 1, perPass: 2 })
})

describe('classifyFailure', () => {
  it('tells what the user can fix from what to wait out', () => {
    expect(classifyFailure('ra', { status: 401 })).toBe('key')
    expect(classifyFailure('ra', { status: 429 })).toBe('busy')
    expect(classifyFailure('psn', new PsnError('privacy'))).toBe('private')
    expect(classifyFailure('psn', new PsnSyncing())).toBe('busy')
    expect(classifyFailure('xbox', new XboxError('rate-limited', 'quota'))).toBe('busy')
    expect(classifyFailure('xbox', new Error('down'))).toBe('unavailable')
  })
})

describe('passes and their status', () => {
  it('saves where the pass stands, the total, and marks the score fresh when complete', async () => {
    ;(readCache as jest.Mock).mockResolvedValue(null)
    const status = await runScorePass(7, 10_000)
    expect(status).toMatchObject({ complete: true, running: false, points: 1234, platforms: { psn: { state: 'done' } } })
    const saved = (writeCache as jest.Mock).mock.calls.map((c) => c[1])
    expect(saved[0]).toMatchObject({ running: true })
    expect(saved.at(-1)).toMatchObject({ running: false, complete: true })
    expect(query.mock.calls.some(([sql]) => sql === 'UPDATE users SET score_refreshed_at = now() WHERE id = $1')).toBe(true)
  })

  it("the total a pass reports is the header's: vaultTotals, Xbox only for an admin (LB-02)", async () => {
    ;(readCache as jest.Mock).mockResolvedValue(null)
    ;(vaultTotals as jest.Mock).mockResolvedValue(new Map([[7, 800]]))
    userRow = user({ psnaccountid: 'acc', admin: true })
    expect(await runScorePass(7, 10_000)).toMatchObject({ points: 800 })
    expect(vaultTotals).toHaveBeenLastCalledWith([7], true)

    userRow = user({ psnaccountid: 'acc', admin: false })
    await runScorePass(7, 10_000)
    expect(vaultTotals).toHaveBeenLastCalledWith([7], false)
  })

  it('an unfinished pass leaves the row free for the next one', async () => {
    stored = []
    ;(readCache as jest.Mock).mockResolvedValue(null)
    await runScorePass(7, -1)
    expect(query.mock.calls.some(([sql]) => String(sql).includes('make_interval(hours => $2) + make_interval(mins => $3)'))).toBe(true)
  })

  it('continueFill answers a fresh, complete status without a pass, and never runs two at once', async () => {
    ;(readCache as jest.Mock).mockResolvedValue({ complete: true, running: false, points: 9, updatedAt: new Date().toISOString(), platforms: {} })
    await continueFill(7, 10_000)
    expect(loadPsnGames).not.toHaveBeenCalled()

    ;(readCache as jest.Mock).mockResolvedValue({ complete: false, running: true, points: 9, updatedAt: new Date().toISOString(), platforms: {} })
    query.mockImplementationOnce(async () => ({ rowCount: 0 }))
    expect(await continueFill(7, 10_000)).toMatchObject({ running: true })
    expect(loadPsnGames).not.toHaveBeenCalled()
  })

  it('a platform just linked says "calculating" at once', async () => {
    ;(readCache as jest.Mock).mockResolvedValue({ complete: true, running: false, points: 9, updatedAt: '2026-10-20T00:00:00Z', platforms: { ra: { read: 3, total: 3, state: 'done' } } })
    await onPlatformLinked(7, 'steam')
    expect((writeCache as jest.Mock).mock.calls[0][1]).toMatchObject({ complete: false, platforms: { ra: { state: 'done' }, steam: { state: 'reading' } } })
  })

  it('the heartbeat refreshes only a stale score, claiming it first', async () => {
    query.mockResolvedValueOnce({ rowCount: 0 })
    await refreshScoreIfStale(7)
    expect(query).toHaveBeenCalledTimes(1)
    expect(query.mock.calls[0][1]).toEqual([7, '6 hours'])
  })
})
