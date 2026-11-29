jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn() } }))
jest.mock('@/lib/raCache', () => ({ withCache: jest.fn((_k: string, _t: number, fetcher: () => unknown) => fetcher()) }))
jest.mock('@/lib/raClient', () => ({ getAchievementsEarnedBetween: jest.fn() }))
jest.mock('@/lib/psnStore', () => ({ loadPsnEarnedSince: jest.fn() }))
jest.mock('@/lib/steamRecentAchievements', () => ({ describe: jest.fn() }))

import pool from '@/lib/db'
import { withCache } from '@/lib/raCache'
import { getAchievementsEarnedBetween } from '@/lib/raClient'
import { loadPsnEarnedSince } from '@/lib/psnStore'
import { describe as describeSteam } from '@/lib/steamRecentAchievements'
import { loadPsnPeriod, loadRaPeriod, loadSteamPeriod } from './periodAchievements'

const query = pool.query as jest.Mock
const FROM = Date.parse('2026-11-02T00:00:00Z') / 1000
const TO = Date.parse('2026-11-09T00:00:00Z') / 1000

beforeEach(() => {
  jest.clearAllMocks()
  jest.useFakeTimers().setSystemTime(new Date('2026-11-29T12:00:00Z'))
})
afterEach(() => jest.useRealTimers())

describe('RA', () => {
  test('is stored per period, a month for a closed one, oldest first', async () => {
    ;(getAchievementsEarnedBetween as jest.Mock).mockResolvedValue([{ Date: '2026-11-05 10:00:00' }, { Date: '2026-11-03 10:00:00' }])
    const list = await loadRaPeriod('7', 'ivan', 'key', 'week', '2026-11-02')
    expect(list.map((a) => a.Date)).toEqual(['2026-11-03 10:00:00', '2026-11-05 10:00:00'])
    expect(withCache).toHaveBeenCalledWith(`periodAchievements_v1:7:${FROM}:${TO}`, 30 * 86_400_000, expect.any(Function), expect.any(Function))
    expect(getAchievementsEarnedBetween).toHaveBeenCalledWith('ivan', 'key', FROM, TO)
  })

  test('an open period is kept 15 minutes, and a non-array answer is refused', async () => {
    ;(getAchievementsEarnedBetween as jest.Mock).mockResolvedValue([])
    await loadRaPeriod('7', 'ivan', 'key', 'month', '2026-11-01')
    const [, ttl, , valid] = (withCache as jest.Mock).mock.calls[0]
    expect(ttl).toBe(15 * 60_000)
    expect(valid([])).toBe(true)
    expect(valid({ error: 'x' })).toBe(false)
  })
})

describe('Steam', () => {
  test('reads the kept unlocks of the range and describes them', async () => {
    query.mockResolvedValue({ rows: [{ appid: 620, apiname: 'A', unlocktime: String(FROM + 100), title: null }] })
    ;(describeSteam as jest.Mock).mockImplementation(async (_a, _l, unlocks) =>
      unlocks.map((u: { appId: number; gameTitle: string; apiname: string }) => ({
        appId: u.appId, gameTitle: u.gameTitle, apiname: u.apiname, title: 'Name', badgeUrl: '', unlockedAt: '2026-11-02T00:01:40.000Z', globalPct: null,
      })),
    )
    const auth = { id: '7', steamid: '765', apiKey: 'k' }
    const list = await loadSteamPeriod(auth, 'spanish', 'week', '2026-11-02')
    expect(query.mock.calls[0][0]).toContain('u.unlocked_at < to_timestamp($4)')
    expect(query.mock.calls[0][1]).toEqual(['7', '765', FROM, TO])
    expect(describeSteam).toHaveBeenCalledWith(auth, 'spanish', [{ appId: 620, gameTitle: 'App 620', apiname: 'A', unlocktime: FROM + 100 }])
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ Source: 'steam', GameID: 620, Title: 'Name', Date: '2026-11-02 00:01:40' })
  })
})

describe('PSN', () => {
  const trophy = (trophyId: number, earnedAt: string) => ({
    gameId: 1, titleId: 'T', gameTitle: 'G', gameIconUrl: '', trophyId, name: `t${trophyId}`, iconUrl: null, type: 'gold', earnedAt, rarity: null,
  })

  test('applies the end of the range and answers oldest first', async () => {
    ;(loadPsnEarnedSince as jest.Mock).mockResolvedValue([
      trophy(1, '2026-11-09T00:00:00.000Z'),
      trophy(2, '2026-11-08T23:59:59.000Z'),
      trophy(3, '2026-11-03T10:00:00.000Z'),
    ])
    const list = await loadPsnPeriod('acc', 'es-ES', 'week', '2026-11-02')
    expect(loadPsnEarnedSince).toHaveBeenCalledWith('acc', '2026-11-02T00:00:00.000Z', 'es-ES')
    expect(list.map((a) => a.Key)).toEqual(['3', '2'])
  })
})

test('a period that is not one throws before reading anything', async () => {
  await expect(loadPsnPeriod('acc', 'en-US', 'week', '2026-11-03')).rejects.toThrow('bad period')
  expect(loadPsnEarnedSince).not.toHaveBeenCalled()
})
