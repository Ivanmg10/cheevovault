import { endsOf, namedEnds, NAMED_ENDS, unlockName, type YearUnlock } from './wrapUnlocks'

const unlock = (t: number, over: Partial<YearUnlock> = {}): YearUnlock => ({
  source: 'ra', t, gameId: 1, key: `k${t}`, title: `T${t}`, gameTitle: 'G', console: null, gameArt: null, badge: `b${t}`, points: 0, trueRatio: null, hardcore: false, grade: null, rarity: null, ...over,
})

test('the key of a name is the unlock\'s platform, game and achievement', () => {
  expect(unlockName('steam', 620, 'ACH_1')).toBe('steam:620:ACH_1')
})

test('the ends are the first and last few by time, in time order, and all of a short list', () => {
  const list = Array.from({ length: 12 }, (_, i) => unlock(12 - i))
  expect(endsOf(list).map((u) => u.t)).toEqual([1, 2, 3, 4, 5, 8, 9, 10, 11, 12])
  expect(NAMED_ENDS).toBe(5)
  expect(endsOf(list.slice(0, 4)).map((u) => u.t)).toEqual([1, 2, 3, 4].map((n) => n + 8))
})

test('names carry the title and the badge, and an unlock without a title is left out', () => {
  expect(namedEnds([unlock(1), unlock(2, { title: '' }), unlock(3, { badge: null })])).toEqual({
    'ra:1:k1': { title: 'T1', badge: 'b1' },
    'ra:1:k3': { title: 'T3', badge: null },
  })
})
