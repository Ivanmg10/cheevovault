import { activePass, passWindow, utcYearRange, wrapCut, wrapFrom } from './wrapWindow'

const at = (iso: string) => Date.parse(iso)

test('the year starts where UTC+14 reaches 1 January and each pass cuts where its last zone reaches 25 December', () => {
  expect(wrapFrom(2026)).toBe(at('2025-12-31T10:00:00Z') / 1000)
  expect(wrapCut(2026, 1)).toBe(at('2026-12-24T10:00:00Z') / 1000)
  expect(wrapCut(2026, 2)).toBe(at('2026-12-25T12:00:00Z') / 1000)
})

test('the pass 1 window runs until pass 2 starts; pass 2 runs for two days', () => {
  expect(passWindow(2026, 1)).toEqual({ start: wrapCut(2026, 1), end: wrapCut(2026, 2) })
  expect(passWindow(2026, 2).end).toBe(at('2026-12-27T00:00:00Z') / 1000)
})

test('which pass may run now: none outside the windows', () => {
  expect(activePass(at('2026-12-24T09:59:59Z'), 2026)).toBeNull()
  expect(activePass(at('2026-12-24T10:00:00Z'), 2026)).toBe(1)
  expect(activePass(at('2026-12-25T11:59:59Z'), 2026)).toBe(1)
  expect(activePass(at('2026-12-25T12:00:00Z'), 2026)).toBe(2)
  expect(activePass(at('2026-12-27T00:00:00Z'), 2026)).toBeNull()
  expect(activePass(at('2026-11-21T12:00:00Z'), 2026)).toBeNull()
})

test('the comparisons year is 1 January to the end of 24 December in UTC', () => {
  expect(utcYearRange(2026)).toEqual({ from: at('2026-01-01T00:00:00Z') / 1000, to: at('2026-12-25T00:00:00Z') / 1000 })
})

test('a preview cuts at the moment it is built, never past the last cut', () => {
  expect(wrapCut(2026, 0, at('2026-11-22T09:00:00Z'))).toBe(at('2026-11-22T09:00:00Z') / 1000)
  expect(wrapCut(2026, 0, at('2027-02-01T00:00:00Z'))).toBe(wrapCut(2026, 2))
})
