jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))
jest.mock('@/lib/steamProgress', () => ({
  loadGlobalPct: jest.fn(),
  loadSchema: jest.fn(),
  mapWithConcurrency: async <T, R>(items: T[], _limit: number, worker: (i: T) => Promise<R>) => Promise.all(items.map(worker)),
}))

import { queryRows } from '@/lib/queryRows'
import { loadGlobalPct, loadSchema } from '@/lib/steamProgress'
import { readSteam, steamNamedEnds, steamRarity } from './wrapSteam'
import type { YearUnlock } from '@/utils/wrapUnlocks'

const query = queryRows as jest.Mock
const WINDOW = { from: Date.parse('2025-12-31T10:00:00Z') / 1000, cut: Date.parse('2026-12-24T10:00:00Z') / 1000 }
const T = (iso: string) => Date.parse(iso) / 1000
const unlock = (over: Partial<YearUnlock>): YearUnlock => ({
  source: 'steam', t: 1, gameId: 620, key: 'A', title: '', gameTitle: 'Portal 2', console: null, gameArt: null, badge: null, points: 0, trueRatio: null, hardcore: false, grade: null, rarity: null, ...over,
})

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  delete process.env.STEAM_API_KEY
})

describe('readSteam', () => {
  const games = [{ id: 620, title: 'Portal 2', total: 3, completed: true }, { id: 10, title: 'Half-Life', total: 2, completed: false }]

  test('the kept unlocks of the window, named from the score, with the cover', async () => {
    query.mockResolvedValueOnce([{ appid: 620, apiname: 'ACH_A', at: String(T('2026-05-01T10:00:00Z')) }]).mockResolvedValueOnce([])
    const read = await readSteam('4', '7656', games, WINDOW)
    expect(query.mock.calls[0][1]).toEqual(['4', '7656', WINDOW.from, WINDOW.cut])
    expect(read.unlocks).toEqual([expect.objectContaining({ source: 'steam', gameId: 620, key: 'ACH_A', gameTitle: 'Portal 2', t: T('2026-05-01T10:00:00Z') })])
    expect(read.unlocks[0].gameArt).toContain('620')
  })

  test('a finished game is dated by its last unlock only when every achievement has a date, and only if that is in the year', async () => {
    query
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ appid: 620, n: 3, last: String(T('2026-06-10T08:00:00Z')) }])
    const full = await readSteam('4', '7656', games, WINDOW)
    expect(full.completed).toEqual([expect.objectContaining({ id: 620, kind: 'perfect', at: '2026-06-10T08:00:00.000Z', title: 'Portal 2' })])

    query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ appid: 620, n: 2, last: String(T('2026-06-10T08:00:00Z')) }])
    expect((await readSteam('4', '7656', games, WINDOW)).completed).toEqual([])

    query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ appid: 620, n: 3, last: String(T('2025-06-10T08:00:00Z')) }])
    expect((await readSteam('4', '7656', games, WINDOW)).completed).toEqual([])
  })

  test('no finished games asks the table nothing more', async () => {
    query.mockResolvedValueOnce([])
    await readSteam('4', '7656', [games[1]], WINDOW)
    expect(query).toHaveBeenCalledTimes(1)
  })
})

describe('steamRarity', () => {
  test('the rarest by Steam\'s global percentage, named from the schema when the app key is set', async () => {
    process.env.STEAM_API_KEY = 'key'
    ;(loadGlobalPct as jest.Mock).mockResolvedValue(new Map([['A', 40], ['B', 0.7]]))
    ;(loadSchema as jest.Mock).mockResolvedValue([{ name: 'B', displayName: 'Beat it', icon: 'https://x/b.jpg' }])
    const { rarest: out, avgRarity } = await steamRarity([unlock({ key: 'A' }), unlock({ key: 'B', t: 5 })])
    expect(avgRarity).toBeCloseTo(20.35)
    expect(out).toEqual([expect.objectContaining({ title: 'Beat it', badge: 'https://x/b.jpg', rarity: 0.7, gameTitle: 'Portal 2' }), expect.objectContaining({ title: 'A', rarity: 40 })])
  })

  test('without the app key, or when the schema fails, the achievement key is its name', async () => {
    ;(loadGlobalPct as jest.Mock).mockResolvedValue(new Map([['B', 0.7]]))
    expect((await steamRarity([unlock({ key: 'B' })])).rarest[0].title).toBe('B')
    process.env.STEAM_API_KEY = 'key'
    ;(loadSchema as jest.Mock).mockRejectedValue(new Error('down'))
    expect((await steamRarity([unlock({ key: 'B' })])).rarest[0]).toMatchObject({ title: 'B', badge: null })
  })

  test('games Steam gives no percentages for have no rarity, so no rare list', async () => {
    ;(loadGlobalPct as jest.Mock).mockResolvedValue(new Map())
    expect(await steamRarity([unlock({ key: 'A' })])).toEqual({ rarest: [], avgRarity: null })
  })

  test('the average counts only the unlocks whose percentage is known', async () => {
    ;(loadGlobalPct as jest.Mock).mockResolvedValue(new Map([['A', 10], ['B', 30]]))
    expect((await steamRarity([unlock({ key: 'A' }), unlock({ key: 'B' }), unlock({ key: 'C' })])).avgRarity).toBe(20)
  })
})

describe('steamNamedEnds', () => {
  const list = Array.from({ length: 14 }, (_, i) => unlock({ key: `K${i}`, t: i + 1 }))

  test('only the first and last five carry their schema name and icon; the others stay as they are', async () => {
    process.env.STEAM_API_KEY = 'key'
    ;(loadSchema as jest.Mock).mockResolvedValue(list.map((u) => ({ name: u.key, displayName: `Name ${u.key}`, icon: `https://x/${u.key}.jpg` })))
    const out = await steamNamedEnds(list)
    expect(out.filter((u) => u.title).map((u) => u.key)).toEqual(['K0', 'K1', 'K2', 'K3', 'K4', 'K9', 'K10', 'K11', 'K12', 'K13'])
    expect(out[0]).toMatchObject({ title: 'Name K0', badge: 'https://x/K0.jpg' })
  })

  test('without the app key, or when the schema fails, nothing is named and nothing breaks', async () => {
    expect((await steamNamedEnds(list)).every((u) => u.title === '')).toBe(true)
    process.env.STEAM_API_KEY = 'key'
    ;(loadSchema as jest.Mock).mockRejectedValue(new Error('down'))
    expect((await steamNamedEnds(list)).every((u) => u.title === '')).toBe(true)
  })
})
