jest.mock('@/lib/raCache', () => ({ withCache: jest.fn((_key: string, _ttl: number, fetcher: () => unknown) => fetcher()) }))
jest.mock('@/lib/raClient', () => ({ getUserAwards: jest.fn(), getGameInfoAndUserProgress: jest.fn() }))
jest.mock('@/lib/raYear', () => ({ loadRaYear: jest.fn() }))
jest.mock('@/lib/steamProgress', () => ({ mapWithConcurrency: async <T, R>(items: T[], _limit: number, worker: (i: T) => Promise<R>) => Promise.all(items.map(worker)) }))
jest.mock('@/lib/raKey', () => ({ readRaKey: jest.fn((v: string | null) => v) }))

import { getGameInfoAndUserProgress, getUserAwards } from '@/lib/raClient'
import { loadRaYear } from '@/lib/raYear'
import { completedFromAwards, hardestGames, raCredentials, raRarest, readRa } from './wrapRa'
import type { UserAwards } from '@/types/types'
import type { YearUnlock } from '@/utils/wrapUnlocks'

const award = (over: Record<string, unknown>) => ({ AwardedAt: '2026-04-01 10:00:00', AwardType: 'Mastery/Completion', AwardData: 1, AwardDataExtra: 1, Title: 'Game', ConsoleName: 'SNES', ImageIcon: '/Images/001.png', ...over })
const awards = (list: unknown[]) => ({ TotalAwardsCount: list.length, VisibleUserAwards: list }) as unknown as UserAwards
const unlock = (over: Partial<YearUnlock>): YearUnlock => ({
  source: 'ra', t: 1, gameId: 1, key: '1', title: 'T', gameTitle: 'G', console: null, gameArt: null, badge: null, points: 10, trueRatio: 10, hardcore: true, grade: null, rarity: null, ...over,
})

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('without a username or a usable key there are no credentials: the wrap has no RA block', () => {
  expect(raCredentials({ rausername: null, raid: 'k' })).toBeNull()
  expect(raCredentials({ rausername: 'me', raid: null })).toBeNull()
  expect(raCredentials({ rausername: 'me', raid: 'k' })).toEqual({ rausername: 'me', key: 'k' })
})

describe('completedFromAwards', () => {
  test('one entry per game with its latest date, a mastery when any award is hardcore, a completion otherwise', () => {
    const out = completedFromAwards(awards([
      award({ AwardData: 1, AwardDataExtra: 0, AwardedAt: '2026-03-01 00:00:00' }),
      award({ AwardData: 1, AwardDataExtra: 1, AwardedAt: '2026-05-01 12:00:00' }),
      award({ AwardData: 2, AwardDataExtra: 0, Title: 'Soft' }),
      award({ AwardData: 3, AwardType: 'Game Beaten' }),
    ]))
    expect(out).toHaveLength(2)
    expect(out.find((c) => c.id === 1)).toMatchObject({ kind: 'mastery', at: '2026-05-01T12:00:00.000Z', title: 'Game', console: 'SNES' })
    expect(out.find((c) => c.id === 2)?.kind).toBe('completion')
  })

  test('an award with no readable date is left out', () => {
    expect(completedFromAwards(awards([award({ AwardedAt: '' })]))).toEqual([])
  })
})

test('the year and the awards of the player\'s own account, through the shared caches', async () => {
  ;(loadRaYear as jest.Mock).mockResolvedValue([{ Date: '2026-03-05 18:22:10', HardcoreMode: '1', AchievementID: 7, Title: 'T', Points: 5, GameID: 3, GameTitle: 'G', ConsoleName: 'SNES', BadgeName: '1' }])
  ;(getUserAwards as jest.Mock).mockResolvedValue(awards([award({ AwardData: 3 })]))
  const read = await readRa('9', { rausername: 'me', key: 'k' })
  expect(loadRaYear).toHaveBeenCalledWith('9', 'me', 'k')
  expect(getUserAwards).toHaveBeenCalledWith('me', 'k')
  expect(read.unlocks).toHaveLength(1)
  expect(read.completed.map((c) => c.id)).toEqual([3])
})

test('RA failing is thrown, so the platform is left out and never half drawn', async () => {
  ;(loadRaYear as jest.Mock).mockRejectedValue(new Error('429'))
  ;(getUserAwards as jest.Mock).mockResolvedValue(awards([]))
  await expect(readRa('9', { rausername: 'me', key: 'k' })).rejects.toThrow('429')
})

test('the hardest games are those with the highest true ratio per point', () => {
  const list = [unlock({ gameId: 1, points: 10, trueRatio: 20 }), unlock({ gameId: 2, points: 10, trueRatio: 90 }), unlock({ gameId: 3, points: 0, trueRatio: 50 }), unlock({ gameId: 4, points: 5, trueRatio: null })]
  expect(hardestGames(list, 2)).toEqual([2, 1])
})

describe('raRarest', () => {
  const creds = { rausername: 'me', key: 'k' }

  test('rarity is the awards over the game\'s players, hardcore against hardcore players', async () => {
    ;(getGameInfoAndUserProgress as jest.Mock).mockResolvedValue({ NumDistinctPlayers: 1000, NumDistinctPlayersHardcore: 200, Achievements: { 1: { NumAwarded: 100, NumAwardedHardcore: 2 }, 2: { NumAwarded: 300, NumAwardedHardcore: 10 } } })
    const out = await raRarest(creds, [unlock({ key: '1', title: 'hard' }), unlock({ key: '2', hardcore: false, title: 'soft' })])
    expect(out.map((r) => [r.title, r.rarity])).toEqual([['hard', 1], ['soft', 30]])
  })

  test('a game RA will not answer is skipped, never the whole list', async () => {
    ;(getGameInfoAndUserProgress as jest.Mock).mockImplementation(async (_u: string, _k: string, id: number) => {
      if (id === 1) throw new Error('boom')
      return { NumDistinctPlayers: 100, NumDistinctPlayersHardcore: 100, Achievements: { 5: { NumAwarded: 1, NumAwardedHardcore: 1 } } }
    })
    const out = await raRarest(creds, [unlock({ gameId: 1, key: '5', trueRatio: 90 }), unlock({ gameId: 2, key: '5', trueRatio: 50 })])
    expect(out.map((r) => r.gameId)).toEqual([2])
  })
})
