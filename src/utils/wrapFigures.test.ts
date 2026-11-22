import { longestUtcStreak, wrapFigures } from './wrapFigures'
import type { WrapCompleted, WrapUnlock } from '@/types/wrap'

const t = (iso: string) => Date.parse(iso) / 1000
const unlock = (iso: string, source: WrapUnlock[1] = 'ra'): WrapUnlock => [t(iso), source, 1, iso]
const done = (iso: string, source: WrapCompleted['source'] = 'ra'): WrapCompleted => ({ source, id: 1, title: 'G', console: null, art: null, at: iso, kind: 'mastery' })

test('the longest run of consecutive UTC days, and none without unlocks', () => {
  expect(longestUtcStreak([])).toBe(0)
  const times = ['2026-03-01T23:59:00Z', '2026-03-02T00:01:00Z', '2026-03-03T10:00:00Z', '2026-03-10T10:00:00Z'].map(t)
  expect(longestUtcStreak(times)).toBe(3)
})

test('figures count the UTC year, drop Xbox and an unverified PSN, and keep the points as given', () => {
  const unlocks = [unlock('2026-02-01T10:00:00Z'), unlock('2026-02-02T10:00:00Z', 'psn'), unlock('2026-02-03T10:00:00Z', 'xbox'), unlock('2025-12-31T20:00:00Z'), unlock('2026-12-25T01:00:00Z')]
  const completed = [done('2026-05-01T00:00:00Z'), done('2026-05-02T00:00:00Z', 'psn'), done('2026-05-03T00:00:00Z', 'xbox')]
  expect(wrapFigures(2026, unlocks, completed, 400, false)).toEqual({ achievements: 1, completed: 1, streak: 1, points: 400 })
  expect(wrapFigures(2026, unlocks, completed, 400, true)).toEqual({ achievements: 2, completed: 2, streak: 2, points: 400 })
})
