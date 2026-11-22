jest.mock('@/lib/wrapInputs', () => ({
  loadWrapUser: jest.fn(), loadHidden: jest.fn(), loadScore: jest.fn(), loadHours: jest.fn(), loadPeriods: jest.fn(),
  psnMinutes: jest.fn(() => new Map([['psn:2018800', 45]])),
  raMinutes: jest.fn(() => new Map([['ra:1', 90]])),
}))
jest.mock('@/lib/wrapRa', () => ({ raCredentials: jest.fn(), readRa: jest.fn(), raRarest: jest.fn() }))
jest.mock('@/lib/wrapSteam', () => ({ readSteam: jest.fn(), steamRarity: jest.fn(), steamNamedEnds: jest.fn() }))
jest.mock('@/lib/wrapPsn', () => ({ readPsn: jest.fn(), psnRarest: jest.fn(() => []) }))
jest.mock('@/lib/wrapXbox', () => ({ readXbox: jest.fn() }))

import { loadHidden, loadHours, loadPeriods, loadScore, loadWrapUser } from '@/lib/wrapInputs'
import { raCredentials, raRarest, readRa } from '@/lib/wrapRa'
import { readSteam, steamNamedEnds, steamRarity } from '@/lib/wrapSteam'
import { readPsn } from '@/lib/wrapPsn'
import { readXbox } from '@/lib/wrapXbox'
import { buildWrap, WrapUnavailable } from './wrapBuild'

const T = (iso: string) => Date.parse(iso) / 1000
const user = (over: Record<string, unknown> = {}) => ({
  id: 4, rausername: 'me', raid: 'k', steamid: '7656', psnaccountid: 'acc', xboxxuid: 'x1', admin: false, psnVerified: true, preferences: null, ...over,
})
const unlock = (over: Record<string, unknown>) => ({
  source: 'ra', t: T('2026-03-01T10:00:00Z'), gameId: 1, key: '1', title: 'T', gameTitle: 'G', console: 'SNES', gameArt: null, badge: null, points: 5, trueRatio: 10, hardcore: true, grade: null, rarity: null, ...over,
})

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(loadWrapUser as jest.Mock).mockResolvedValue(user())
  ;(loadHidden as jest.Mock).mockResolvedValue({ games: new Set(), consoles: {} })
  ;(loadScore as jest.Mock).mockResolvedValue({ steam: [{ id: 620, title: 'Portal 2', total: 3, completed: false }], known: new Set(['ra:1']), before: new Set(['ra:1']) })
  ;(loadHours as jest.Mock).mockResolvedValue({ minutes: new Map([['620', 120]]), since: '2026-11-21', rows: new Map() })
  ;(loadPeriods as jest.Mock).mockResolvedValue([{ source: 'ra', start: '2026-03-01', points: 80 }])
  ;(raCredentials as jest.Mock).mockReturnValue({ rausername: 'me', key: 'k' })
  ;(readRa as jest.Mock).mockResolvedValue({ unlocks: [unlock({})], completed: [] })
  ;(raRarest as jest.Mock).mockResolvedValue([])
  ;(readSteam as jest.Mock).mockResolvedValue({ unlocks: [unlock({ source: 'steam', gameId: 620, console: null, gameTitle: 'Portal 2' })], completed: [] })
  ;(steamRarity as jest.Mock).mockResolvedValue({ rarest: [], avgRarity: 12.5 })
  ;(steamNamedEnds as jest.Mock).mockImplementation(async (unlocks: unknown[]) => unlocks.map((u) => ({ ...(u as object), title: 'Named', badge: 'https://x/b.png' })))
  ;(readPsn as jest.Mock).mockResolvedValue({
    read: { unlocks: [unlock({ source: 'psn', gameId: 2018800, grade: 'gold', console: 'PS5' })], completed: [] },
    meta: [{ source: 'psn', id: 2018800, title: 'Bloodborne', console: 'PS5', art: null }],
    playedAs: new Map(),
  })
  ;(readXbox as jest.Mock).mockResolvedValue({ unlocks: [unlock({ source: 'xbox', gameId: 9, console: 'Xbox' })], completed: [] })
})

test('builds a snapshot from every linked platform, with the hours, the points and the player\'s own year cut', async () => {
  const snap = (await buildWrap(4, 2026, 1, Date.UTC(2026, 11, 24, 11)))!
  expect(snap.platforms).toEqual(['ra', 'steam', 'psn'])
  expect(snap.failed).toEqual([])
  expect(snap.cut).toBe(T('2026-12-24T10:00:00Z'))
  expect(snap.games.find((g) => g.id === 620)?.minutes).toBe(120)
  expect(snap.games.find((g) => g.id === 2018800)?.minutes).toBe(45)
  expect(snap.games.find((g) => g.source === 'ra' && g.id === 1)?.minutes).toBe(90)
  expect(snap.points.total).toBe(80)
  expect(snap.hoursSince).toBe('2026-11-21')
  expect(snap.joinedThisYear).toBe(false)
  expect(readRa).toHaveBeenCalledWith('4', { rausername: 'me', key: 'k' })
})

test('Xbox is never read for a player who is not an admin, and is for an admin', async () => {
  await buildWrap(4, 2026, 1)
  expect(readXbox).not.toHaveBeenCalled()
  ;(loadWrapUser as jest.Mock).mockResolvedValue(user({ admin: true }))
  const snap = (await buildWrap(4, 2026, 1))!
  expect(readXbox).toHaveBeenCalledWith('4', 'x1', 'en')
  expect(snap.platforms).toContain('xbox')
})

test('a player without a usable RA key gets no RA block and the rest still builds', async () => {
  ;(raCredentials as jest.Mock).mockReturnValue(null)
  const snap = (await buildWrap(4, 2026, 1))!
  expect(readRa).not.toHaveBeenCalled()
  expect(snap.ra).toBeUndefined()
  expect(snap.platforms).toEqual(['steam', 'psn'])
  expect(snap.failed).toEqual([])
})

test('a platform that fails is left out, named and logged, and the snapshot still builds', async () => {
  ;(readPsn as jest.Mock).mockRejectedValue(new Error('psn-snapshot-not-ready'))
  const snap = (await buildWrap(4, 2026, 1))!
  expect(snap.platforms).toEqual(['ra', 'steam'])
  expect(snap.failed).toEqual(['psn'])
  expect(snap.psn).toBeUndefined()
  expect(console.error).toHaveBeenCalled()
})

test('when every linked platform fails the build throws, so nothing empty is kept', async () => {
  ;(loadWrapUser as jest.Mock).mockResolvedValue(user({ steamid: null, psnaccountid: null }))
  ;(readRa as jest.Mock).mockRejectedValue(new Error('429'))
  await expect(buildWrap(4, 2026, 1)).rejects.toBeInstanceOf(WrapUnavailable)
})

test('a player with one platform builds with only that one', async () => {
  ;(loadWrapUser as jest.Mock).mockResolvedValue(user({ rausername: null, raid: null, psnaccountid: null }))
  ;(raCredentials as jest.Mock).mockReturnValue(null)
  const snap = (await buildWrap(4, 2026, 1))!
  expect(snap.platforms).toEqual(['steam'])
})

test('a player with nothing linked, or no player, has no snapshot', async () => {
  ;(raCredentials as jest.Mock).mockReturnValue(null)
  ;(loadWrapUser as jest.Mock).mockResolvedValue(user({ steamid: null, psnaccountid: null, xboxxuid: null }))
  expect(await buildWrap(4, 2026, 1)).toBeNull()
  ;(loadWrapUser as jest.Mock).mockResolvedValue(null)
  expect(await buildWrap(4, 2026, 1)).toBeNull()
})

test('a player with nothing played before the year is a newcomer, and the second pass cuts later', async () => {
  ;(loadScore as jest.Mock).mockResolvedValue({ steam: [], known: new Set(['ra:1']), before: new Set() })
  const snap = (await buildWrap(4, 2026, 2))!
  expect(snap.joinedThisYear).toBe(true)
  expect(snap.pass).toBe(2)
  expect(snap.cut).toBe(T('2026-12-25T12:00:00Z'))
})

test('hidden games and consoles of the player are taken out of what each platform gave', async () => {
  ;(loadHidden as jest.Mock).mockResolvedValue({ games: new Set(['steam:620']), consoles: { ra: new Set(['SNES']) } })
  const snap = (await buildWrap(4, 2026, 1))!
  expect(snap.unlocks.map(([, source]) => source)).toEqual(['psn'])
})

test('a preview (pass 0) cuts at the moment it is built, and the Steam names and average reach the snapshot', async () => {
  const now = Date.UTC(2026, 10, 22, 9)
  const snap = (await buildWrap(4, 2026, 0, now))!
  expect(snap.pass).toBe(0)
  expect(snap.cut).toBe(now / 1000)
  expect(snap.builtAt).toBe(new Date(now).toISOString())
  expect(snap.steam).toMatchObject({ avgRarity: 12.5, perfect: 0 })
  expect(snap.named['steam:620:1']).toEqual({ title: 'Named', badge: 'https://x/b.png' })
  expect(snap.ra).toMatchObject({ points: 5, truePoints: 10, retroRatio: 2 })
})
