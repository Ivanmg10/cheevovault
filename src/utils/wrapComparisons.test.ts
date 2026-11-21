import { compareAll, MIN_PLAYERS } from './wrapComparisons'
import type { WrapFigures } from '@/types/wrap'

const figures = (achievements: number, extra: Partial<WrapFigures> = {}): WrapFigures => ({ achievements, completed: 0, streak: 0, points: 0, ...extra })
const crowd = (n: number, make: (i: number) => WrapFigures) => new Map(Array.from({ length: n }, (_, i) => [i + 1, make(i)] as const))

test('a figure is compared only when at least 20 players have it', () => {
  const few = compareAll(crowd(MIN_PLAYERS - 1, (i) => figures(i + 1)))
  expect(few.get(1)).toEqual({})
  const enough = compareAll(crowd(MIN_PLAYERS, (i) => figures(i + 1)))
  expect(enough.get(1)?.achievements).toEqual({ value: 1, percent: 0, players: 20 })
  expect(enough.get(20)?.achievements).toEqual({ value: 20, percent: 95, players: 20 })
})

test('players without the figure do not count as having it, and get no comparison', () => {
  const all = crowd(25, (i) => figures(i < 5 ? 0 : i))
  const out = compareAll(all)
  expect(out.get(1)).toEqual({})
  expect(out.get(25)?.achievements?.players).toBe(20)
})

test('each figure has its own crowd, and ties share the same percentile', () => {
  const all = crowd(30, (i) => figures(10, { streak: i < 20 ? 3 : 0, completed: i < 10 ? 1 : 0 }))
  const out = compareAll(all)
  expect(out.get(1)?.streak?.percent).toBe(0)
  expect(out.get(1)?.completed).toBeUndefined()
  expect(out.get(30)?.achievements?.percent).toBe(0)
})
