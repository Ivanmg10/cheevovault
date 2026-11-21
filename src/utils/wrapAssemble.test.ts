import { assembleWrap, visibleRead, type AssembleInput, type Hidden, type PlatformRead } from './wrapAssemble'
import { compactUnlocks, fromRecent, type YearUnlock } from './wrapUnlocks'
import { wrapCut, wrapFrom } from './wrapWindow'
import { WRAP_VERSION, type WrapCompleted } from '@/types/wrap'
import type { RecentAchievement } from '@/types/types'

const T = (iso: string) => Date.parse(iso) / 1000
const WINDOW = { from: wrapFrom(2026), cut: wrapCut(2026, 1) }
const NO_HIDDEN: Hidden = { games: new Set(), consoles: {} }

const unlock = (over: Partial<YearUnlock>): YearUnlock => ({
  source: 'ra', t: T('2026-03-01T10:00:00Z'), gameId: 1, key: 'k', title: 'Ach', gameTitle: 'Game', console: 'SNES', gameArt: 'art', badge: 'badge',
  points: 0, trueRatio: null, hardcore: false, grade: null, rarity: null, ...over,
})
const done = (over: Partial<WrapCompleted>): WrapCompleted => ({ source: 'ra', id: 1, title: 'Game', console: 'SNES', art: 'art', at: '2026-04-01T00:00:00.000Z', kind: 'mastery', ...over })

const ra: PlatformRead = {
  unlocks: [
    unlock({ gameId: 10, key: '1', points: 10, trueRatio: 30, hardcore: true, t: T('2026-02-01T10:00:00Z') }),
    unlock({ gameId: 10, key: '2', points: 50, trueRatio: 90, hardcore: true, title: 'Big one', t: T('2026-02-02T10:00:00Z') }),
    unlock({ gameId: 11, key: '3', points: 5, console: 'Mega Drive', gameTitle: 'Sonic', t: T('2026-02-03T10:00:00Z') }),
  ],
  completed: [done({ id: 10 })],
  rarest: [{ source: 'ra', gameId: 10, gameTitle: 'Game', title: 'Big one', badge: 'badge', rarity: 0.8, t: T('2026-02-02T10:00:00Z') }],
}
const steam: PlatformRead = {
  unlocks: [unlock({ source: 'steam', gameId: 620, key: 'ACH_1', gameTitle: 'Portal 2', console: null, t: T('2026-05-01T10:00:00Z') })],
  completed: [done({ source: 'steam', id: 620, kind: 'perfect', console: null })],
  rarest: [{ source: 'steam', gameId: 620, gameTitle: 'Portal 2', title: 'Rare', badge: null, rarity: 2, t: T('2026-05-01T10:00:00Z') }],
}
const psn: PlatformRead = {
  unlocks: [
    unlock({ source: 'psn', gameId: 2018800, key: '1', grade: 'platinum', console: 'PS5', t: T('2026-06-01T10:00:00Z'), rarity: 1.2 }),
    unlock({ source: 'psn', gameId: 2018800, key: '2', grade: 'bronze', console: 'PS5', t: T('2026-06-02T10:00:00Z') }),
    unlock({ source: 'psn', gameId: 4455500, key: '1', grade: 'gold', console: 'PS4', t: T('2026-06-03T10:00:00Z') }),
  ],
  completed: [done({ source: 'psn', id: 2018800, kind: 'platinum', console: 'PS5' })],
  rarest: [],
}
const xbox: PlatformRead = { unlocks: [unlock({ source: 'xbox', gameId: 9, key: 'x', console: 'Xbox Series' })], completed: [], rarest: [] }

const base: AssembleInput = {
  year: 2026, pass: 1, now: Date.UTC(2026, 11, 24, 11), admin: false, joinedThisYear: false, platforms: {}, failed: [],
  minutes: new Map(), meta: new Map(), known: new Set(), before: new Set(), hoursSince: null, periods: [], psnVerified: true,
}

test('a player with every platform gets a block per platform with its own figures', () => {
  const snap = assembleWrap({ ...base, platforms: { ra, steam, psn }, minutes: new Map([['steam:620', 300]]), hoursSince: '2026-11-21' })
  expect(snap.version).toBe(WRAP_VERSION)
  expect(snap.platforms).toEqual(['ra', 'steam', 'psn'])
  expect(snap.unlocks).toHaveLength(7)
  expect(snap.ra).toMatchObject({ unlocks: 3, hardcore: 2, softcore: 1, points: 60, truePoints: 120, retroRatio: 2, mostValuable: { title: 'Big one', points: 50 } })
  expect(snap.ra?.consoles).toEqual([{ name: 'SNES', games: 1, unlocks: 2 }, { name: 'Mega Drive', games: 1, unlocks: 1 }])
  expect(snap.steam).toMatchObject({ unlocks: 1, games: 1, avgRarity: null, perfect: 1 })
  expect(snap.psn).toMatchObject({ unlocks: 3, games: 2, grades: { bronze: 1, silver: 0, gold: 1, platinum: 1 }, ps5: { games: 1, unlocks: 2 }, ps4: { games: 1, unlocks: 1 } })
  expect(snap.completed.map((c) => c.kind)).toEqual(['mastery', 'perfect', 'platinum'])
  expect(snap.rarest.map((r) => r.rarity)).toEqual([0.8, 2])
  expect(snap.games.find((g) => g.id === 620)?.minutes).toBe(300)
  expect(snap.hoursSince).toBe('2026-11-21')
  expect(snap.from).toBe(WINDOW.from)
  expect(snap.cut).toBe(WINDOW.cut)
})

test('the unlocks are kept compact and oldest first, with nothing else about the account', () => {
  const snap = assembleWrap({ ...base, platforms: { ra } })
  expect(snap.unlocks[0]).toEqual([T('2026-02-01T10:00:00Z'), 'ra', 10, '1'])
  expect(Object.keys(snap)).not.toEqual(expect.arrayContaining(['username', 'raid', 'userId']))
  expect(JSON.stringify(snap)).not.toMatch(/raid|username|apiKey/i)
})

test('a player with one platform has only its block', () => {
  const snap = assembleWrap({ ...base, platforms: { steam } })
  expect(snap.platforms).toEqual(['steam'])
  expect(snap.ra).toBeUndefined()
  expect(snap.psn).toBeUndefined()
  expect(snap.gamesPlayed).toBe(1)
})

test('a player who joined in November has a short snapshot, not an empty one', () => {
  const late = { ...ra, unlocks: [unlock({ t: T('2026-11-20T10:00:00Z') })], completed: [] }
  const snap = assembleWrap({ ...base, joinedThisYear: true, platforms: { ra: late }, known: new Set(['ra:1']) })
  expect(snap.joinedThisYear).toBe(true)
  expect(snap.unlocks).toHaveLength(1)
  expect(snap.gamesNew).toBe(1)
  expect(snap.completed).toEqual([])
  expect(snap.points.total).toBe(0)
})

test('Xbox is in only for an admin, whatever was read', () => {
  const plain = assembleWrap({ ...base, platforms: { ra, xbox } })
  expect(plain.platforms).toEqual(['ra'])
  expect(plain.xbox).toBeUndefined()
  expect(plain.unlocks.every(([, source]) => source !== 'xbox')).toBe(true)
  const admin = assembleWrap({ ...base, admin: true, platforms: { ra, xbox } })
  expect(admin.platforms).toEqual(['ra', 'xbox'])
  expect(admin.xbox).toEqual({ unlocks: 1, games: 1 })
})

test('figures leave out Xbox and an unverified PSN, and carry the Vault Points of the year', () => {
  const periods = [{ source: 'ra', start: '2026-02-01', points: 120 }]
  const unverified = assembleWrap({ ...base, admin: true, platforms: { ra, psn, xbox }, periods, psnVerified: false })
  const verified = assembleWrap({ ...base, admin: true, platforms: { ra, psn, xbox }, periods, psnVerified: true })
  expect(unverified.figures).toMatchObject({ achievements: 3, completed: 1, points: 120 })
  expect(verified.figures).toMatchObject({ achievements: 6, completed: 2, points: 120 })
  expect(unverified.points).toEqual({ total: 120, bySource: { ra: 120 }, months: [0, 120, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] })
  expect(unverified.comparisons).toEqual({})
})

test('the failed platforms are named and the rest still builds', () => {
  const snap = assembleWrap({ ...base, platforms: { steam }, failed: ['ra'] })
  expect(snap.failed).toEqual(['ra'])
  expect(snap.platforms).toEqual(['steam'])
})

describe('visibleRead', () => {
  test('hidden games and unticked consoles are out, from the unlocks and the finished games', () => {
    const hidden: Hidden = { games: new Set(['ra:11']), consoles: { ra: new Set(['SNES']) } }
    const read = visibleRead('ra', ra, WINDOW, hidden)
    expect(read.unlocks).toEqual([])
    expect(read.completed).toEqual([])
    const onlyGame = visibleRead('ra', ra, WINDOW, { games: new Set(['ra:11']), consoles: {} })
    expect(onlyGame.unlocks.map((u) => u.gameId)).toEqual([10, 10])
    const onlyConsole = visibleRead('ra', ra, WINDOW, { games: new Set(), consoles: { ra: new Set(['Mega Drive']) } })
    expect(onlyConsole.unlocks.map((u) => u.gameId)).toEqual([10, 10])
    expect(visibleRead('ra', ra, WINDOW, NO_HIDDEN).unlocks).toHaveLength(3)
  })

  test('what falls outside the cut or before the year is out', () => {
    const early = unlock({ t: WINDOW.from - 1 })
    const late = unlock({ t: WINDOW.cut })
    const inside = unlock({ t: WINDOW.cut - 1 })
    const read = visibleRead('ra', { unlocks: [early, inside, late], completed: [done({ at: '2027-01-01T00:00:00.000Z' }), done({ at: '2026-05-01T00:00:00.000Z' })] }, WINDOW, NO_HIDDEN)
    expect(read.unlocks).toEqual([inside])
    expect(read.completed).toHaveLength(1)
  })
})

describe('fromRecent', () => {
  const raw: RecentAchievement = {
    Date: '2026-03-05 18:22:10', HardcoreMode: '1', AchievementID: 77, Title: 'T', Description: '', BadgeName: '12345', Points: 25, TrueRatio: 60,
    GameID: 5, GameTitle: 'G', GameIcon: '/Images/001.png', ConsoleName: 'SNES',
  }

  test('reads an RA unlock: UTC time, hardcore, points, RA picture URLs', () => {
    const u = fromRecent('ra', raw)!
    expect(u.t).toBe(T('2026-03-05T18:22:10Z'))
    expect(u).toMatchObject({ source: 'ra', gameId: 5, key: '77', hardcore: true, points: 25, trueRatio: 60, console: 'SNES' })
    expect(u.badge).toContain('12345')
    expect(u.gameArt).toContain('001.png')
  })

  test('another platform keeps its own pictures and key, never hardcore', () => {
    const u = fromRecent('xbox', { ...raw, Source: 'xbox', Key: 'abc', BadgeUrl: 'https://x/b.png', GameIconUrl: 'https://x/g.png', HardcoreMode: '0', ConsoleName: 'Xbox' })!
    expect(u).toMatchObject({ key: 'abc', badge: 'https://x/b.png', gameArt: 'https://x/g.png', hardcore: false, points: 0 })
  })

  test('an unreadable date is no unlock', () => {
    expect(fromRecent('ra', { ...raw, Date: 'nope' })).toBeNull()
  })

  test('compact form: time, platform, game, key, oldest first', () => {
    expect(compactUnlocks([unlock({ t: 200.9, key: 'b' }), unlock({ t: 100, key: 'a' })])).toEqual([[100, 'ra', 1, 'a'], [200, 'ra', 1, 'b']])
  })
})

test('the first and last five unlocks keep their name and badge; one without a title is left out', () => {
  const many = Array.from({ length: 14 }, (_, i) => unlock({ gameId: 10, key: `k${i}`, title: i === 1 ? '' : `T${i}`, badge: `b${i}`, t: T('2026-03-01T10:00:00Z') + i }))
  const snap = assembleWrap({ ...base, platforms: { ra: { unlocks: many, completed: [] } } })
  expect(Object.keys(snap.named)).toEqual(['ra:10:k0', 'ra:10:k2', 'ra:10:k3', 'ra:10:k4', 'ra:10:k9', 'ra:10:k10', 'ra:10:k11', 'ra:10:k12', 'ra:10:k13'])
  expect(snap.named['ra:10:k13']).toEqual({ title: 'T13', badge: 'b13' })
})

test('the Steam average rarity and its perfect games come from its read; RA without points has no RetroRatio', () => {
  const snap = assembleWrap({ ...base, platforms: { steam: { ...steam, avgRarity: 22.5 }, ra: { unlocks: [unlock({ hardcore: false, points: 5 })], completed: [] } } })
  expect(snap.steam).toMatchObject({ avgRarity: 22.5, perfect: 1 })
  expect(snap.ra).toMatchObject({ points: 0, truePoints: 0, retroRatio: null })
})

test('a preview (pass 0) is cut at the moment it is built', () => {
  const now = Date.UTC(2026, 10, 22, 9)
  const snap = assembleWrap({ ...base, pass: 0, now, platforms: { ra } })
  expect(snap).toMatchObject({ pass: 0, cut: now / 1000, builtAt: new Date(now).toISOString() })
})
