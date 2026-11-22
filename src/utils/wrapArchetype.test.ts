import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import type { WrapCompleted, WrapGame } from '@/types/wrap'
import { ARCHETYPES, archetypeOf } from './wrapArchetype'
import type { WrapYearFigures } from './wrapYear'

const figures = (over: Partial<WrapYearFigures> = {}): WrapYearFigures => ({
  unlocks: [], total: 100, bySource: { ra: 50, steam: 50 }, activeDays: 20, months: [], bestMonth: null, bestDay: null, bestWeek: null,
  streak: { days: 5, start: '', end: '' }, hours: [], peakHour: null, nightShare: 0.05, first: null, last: null, perDay: {}, ...over,
})
const finished = (n: number): WrapCompleted[] => Array.from({ length: n }, (_, i) => ({ source: 'ra', id: i, title: 'x', console: null, art: null, at: '2026-05-01T00:00:00Z', kind: 'mastery' }))
const games = (unlocks: number[], minutes: number | null = null): WrapGame[] => unlocks.map((u, i) => ({ source: 'ra', id: i, title: 'x', console: null, art: null, unlocks: u, minutes, isNew: false }))
const base = { games: games([10, 10, 10, 10]), gamesPlayed: 4, completed: [] as WrapCompleted[] }

test('the fallback holds for anyone, and the list ends with it', () => {
  expect(archetypeOf(base, figures())).toBe('steady')
  expect(ARCHETYPES[ARCHETYPES.length - 1]).toBe('steady')
})

test('each rule, on its own', () => {
  expect(archetypeOf({ ...base, gamesPlayed: 10, completed: finished(3) }, figures())).toBe('collector')
  expect(archetypeOf(base, figures({ bySource: { ra: 75, steam: 25 } }))).toBe('retro')
  expect(archetypeOf({ ...base, gamesPlayed: 30 }, figures())).toBe('explorer')
  expect(archetypeOf(base, figures({ nightShare: 0.4 }))).toBe('night')
  expect(archetypeOf(base, figures({ streak: { days: 60, start: '', end: '' } }))).toBe('constant')
  expect(archetypeOf({ ...base, games: games([60, 20, 20]) }, figures())).toBe('loyal')
  expect(archetypeOf(base, figures({ bySource: { ra: 40, psn: 30, steam: 30 } }))).toBe('allrounder')
})

test('three platforms with a share each make an all-rounder, once nothing earlier holds', () => {
  const even = (over: Partial<WrapYearFigures> = {}) => figures({ bySource: { ra: 50, psn: 25, steam: 25 }, ...over })
  // Fidelity (one game with 40 %) comes first: spread the unlocks so no game does.
  expect(archetypeOf({ ...base, games: games([10, 10, 10, 10, 10, 10]) }, even())).toBe('allrounder')
  expect(archetypeOf({ ...base, games: games([10, 10, 10, 10, 10, 10]) }, even({ bySource: { ra: 90, psn: 10 } }))).toBe('retro')
  expect(archetypeOf({ ...base, games: games([10, 10, 10, 10, 10, 10]) }, even({ bySource: { ra: 60, psn: 40 } }))).toBe('steady')
})

test('the first rule that holds wins', () => {
  const everything = figures({ bySource: { ra: 90, psn: 10 }, nightShare: 0.9, streak: { days: 100, start: '', end: '' } })
  expect(archetypeOf({ games: games([100]), gamesPlayed: 30, completed: finished(5) }, everything)).toBe('collector')
  expect(archetypeOf({ games: games([100]), gamesPlayed: 30, completed: [] }, everything)).toBe('retro')
  expect(archetypeOf({ games: games([100]), gamesPlayed: 30, completed: [] }, { ...everything, bySource: { steam: 100 } })).toBe('explorer')
})

test('the hours count for fidelity too: one game with most of the hours, whatever its unlocks', () => {
  const hours = [{ ...games([1])[0], minutes: 900 }, { ...games([1])[0], id: 9, minutes: 100 }]
  expect(archetypeOf({ ...base, games: hours }, figures())).toBe('loyal')
})

test('a player with no games or unlocks gets the fallback, not an error', () => {
  expect(archetypeOf({ games: [], gamesPlayed: 0, completed: [] }, figures({ total: 0, bySource: {}, nightShare: 0, streak: null }))).toBe('steady')
})

test('the owner\'s fixture is a collector or retro soul by the plan\'s rules, never the fallback by accident', () => {
  const s = wrapSnapshot()
  expect(['collector', 'retro']).toContain(archetypeOf(s, figures({ total: 2102, bySource: { ra: 1613, psn: 379, steam: 110 } })))
})
