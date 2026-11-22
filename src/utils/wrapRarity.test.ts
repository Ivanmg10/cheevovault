import { mergeRarest, pickRarest, rarestOf, shareOfPlayers, toRare } from './wrapRarity'
import type { YearUnlock } from './wrapUnlocks'

const unlock = (key: string, extra: Partial<YearUnlock> = {}): YearUnlock => ({
  source: 'ra', t: 100, gameId: 1, key, title: `T${key}`, gameTitle: 'G', console: null, gameArt: null, badge: `b${key}`, points: 0, trueRatio: null, hardcore: false, grade: null, rarity: null, ...extra,
})

test('the share of players, capped, and nothing without players', () => {
  expect(shareOfPlayers(5, 1000)).toBeCloseTo(0.5)
  expect(shareOfPlayers(2000, 1000)).toBe(100)
  expect(shareOfPlayers(5, 0)).toBeNull()
})

test('the rarest first, unknown rarity out, each achievement once', () => {
  const table: Record<string, number | null> = { a: 40, b: 1.5, c: null, d: 7 }
  const list = [unlock('a'), unlock('b'), unlock('c'), unlock('d'), unlock('b', { t: 200 })]
  expect(rarestOf(list, (u) => table[u.key], 2).map((r) => [r.title, r.rarity])).toEqual([['Tb', 1.5], ['Td', 7]])
  expect(pickRarest(list, (u) => table[u.key])).toHaveLength(3)
})

test('lists of several platforms merge by rarity', () => {
  const a = [toRare(unlock('a'), 5)]
  const b = [toRare(unlock('b', { source: 'psn' }), 0.4), toRare(unlock('c', { source: 'psn' }), 9)]
  expect(mergeRarest([a, b], 2).map((r) => r.rarity)).toEqual([0.4, 5])
})
