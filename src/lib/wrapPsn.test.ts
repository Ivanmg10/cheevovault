jest.mock('@/lib/psnStore', () => ({ loadPsnPlayer: jest.fn(), loadPsnGames: jest.fn(), loadPsnEarnedSince: jest.fn() }))
// The real completion rule behind `withEnrichment` (no enrichment): a mock that handed the games back hid #172's
// missing PSN completions.
jest.mock('@/lib/psnClient', () => ({
  withEnrichment: (games: never[], _e: unknown, known: (g: never) => string | null) => jest.requireActual('@/lib/psnCompletion').withCompletion(games, known),
}))

import { loadPsnEarnedSince, loadPsnGames, loadPsnPlayer } from '@/lib/psnStore'
import { psnRarest, readPsn } from './wrapPsn'

const WINDOW = { from: Date.parse('2025-12-31T10:00:00Z') / 1000, cut: Date.parse('2026-12-24T10:00:00Z') / 1000 }
const player = (over: Record<string, unknown> = {}) => ({ state: 'ok', titlesAt: 1, yearAt: 1, language: 'es-ES', enrichment: null, ...over })
const game = (over: Record<string, unknown> = {}) => ({
  game: { id: 2018800, titleId: 'NPWR20188_00', title: 'Bloodborne', consoleName: 'PS4', coverUrl: 'cover', imageIcon: 'icon', earned: { bronze: 1, silver: 0, gold: 0, platinum: 1 }, playedAs: ['CUSA1_00'], hasDlc: true, pctWon: 100, lastTrophyAt: '2026-06-01T10:00:00.000Z', ...over },
  completedAt: '2026-06-01T10:00:00.000Z',
})
const trophy = (over: Record<string, unknown> = {}) => ({ gameId: 2018800, titleId: 'NPWR20188_00', gameTitle: 'Bloodborne', gameIconUrl: 'gicon', trophyId: 1, name: 'Hunter', iconUrl: 'ticon', type: 'platinum', earnedAt: '2026-06-01T10:00:00.000Z', rarity: 1.2, ...over })

beforeEach(() => jest.clearAllMocks())

test('reads the stored snapshot only: trophies, finished games with the platinum rule, art, console and played titles', async () => {
  ;(loadPsnPlayer as jest.Mock).mockResolvedValue(player())
  ;(loadPsnGames as jest.Mock).mockResolvedValue([game()])
  ;(loadPsnEarnedSince as jest.Mock).mockResolvedValue([trophy()])
  const year = await readPsn('acc', WINDOW)
  expect(loadPsnEarnedSince).toHaveBeenCalledWith('acc', '2025-12-31T10:00:00.000Z', 'es-ES')
  expect(year.read.unlocks).toEqual([expect.objectContaining({ source: 'psn', gameId: 2018800, key: '1', title: 'Hunter', console: 'PS4', gameArt: 'cover', badge: 'ticon', grade: 'platinum', rarity: 1.2 })])
  expect(year.read.completed).toEqual([expect.objectContaining({ id: 2018800, kind: 'platinum', at: '2026-06-01T10:00:00.000Z' })])
  expect(year.meta).toEqual([{ source: 'psn', id: 2018800, title: 'Bloodborne', console: 'PS4', art: 'cover' }])
  expect(year.playedAs.get('psn:2018800')).toEqual(['CUSA1_00'])
})

test('a completion outside the window, or with no date, is not a finished game of the year', async () => {
  ;(loadPsnPlayer as jest.Mock).mockResolvedValue(player())
  ;(loadPsnEarnedSince as jest.Mock).mockResolvedValue([])
  ;(loadPsnGames as jest.Mock).mockResolvedValue([{ ...game(), completedAt: '2025-01-01T00:00:00.000Z' }, { ...game({ id: 2, titleId: 'NPWR00002_00' }), completedAt: null }])
  expect((await readPsn('acc', WINDOW)).read.completed).toEqual([])
})

test('a game with no DLC is finished at its last trophy, as the library dates it, though the store keeps no date', async () => {
  ;(loadPsnPlayer as jest.Mock).mockResolvedValue(player())
  ;(loadPsnEarnedSince as jest.Mock).mockResolvedValue([])
  ;(loadPsnGames as jest.Mock).mockResolvedValue([{ ...game({ hasDlc: false, lastTrophyAt: '2026-11-15T19:40:00.000Z' }), completedAt: null }])
  expect((await readPsn('acc', WINDOW)).read.completed).toEqual([expect.objectContaining({ id: 2018800, kind: 'platinum', at: '2026-11-15T19:40:00.000Z' })])
})

test('a snapshot that is not ready (never synced, private, year not whole) throws so PSN is left out', async () => {
  for (const p of [null, player({ state: 'private' }), player({ titlesAt: null }), player({ yearAt: null })]) {
    ;(loadPsnPlayer as jest.Mock).mockResolvedValue(p)
    await expect(readPsn('acc', WINDOW)).rejects.toThrow('psn-snapshot-not-ready')
  }
  expect(loadPsnEarnedSince).not.toHaveBeenCalled()
})

test('the rarest trophies use the rarity stored with each', () => {
  const unlock = (key: string, rarity: number | null) => ({ source: 'psn' as const, t: 1, gameId: 1, key, title: key, gameTitle: 'G', console: null, gameArt: null, badge: null, points: 0, trueRatio: null, hardcore: false, grade: null, rarity })
  expect(psnRarest([unlock('a', 30), unlock('b', 0.5), unlock('c', null)]).map((r) => r.title)).toEqual(['b', 'a'])
})
