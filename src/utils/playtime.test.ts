import { minutesInRange, type PlaytimeRow } from './playtime'

const row = (gameKey: string, day: string, minutes: number): PlaytimeRow => ({ gameKey, day, minutes })

test('a game whose first row falls inside the range starts from it: a baseline, not played time', () => {
  const rows = [row('a', '2026-03-01', 500), row('a', '2026-04-01', 560)]
  expect(minutesInRange(rows, '2026-01-01', '2026-12-31')).toEqual(new Map([['a', 60]]))
})

test('a rise across both edges counts only what is inside', () => {
  const rows = [row('a', '2025-12-30', 100), row('a', '2026-06-01', 160), row('a', '2027-01-02', 400)]
  expect(minutesInRange(rows, '2026-01-01', '2026-12-31')).toEqual(new Map([['a', 60]]))
})

test('a row on either edge day is inside', () => {
  const rows = [row('a', '2025-12-31', 100), row('a', '2026-12-31', 130)]
  expect(minutesInRange(rows, '2026-01-01', '2026-12-31')).toEqual(new Map([['a', 30]]))
})

test('no rows in the range, or only a baseline, leaves the game out', () => {
  const rows = [row('a', '2025-05-01', 100), row('b', '2026-05-01', 50), row('c', '2027-05-01', 70)]
  expect(minutesInRange(rows, '2026-01-01', '2026-12-31')).toEqual(new Map())
  expect(minutesInRange([], '2026-01-01', '2026-12-31')).toEqual(new Map())
})

test('a drop never gives negative minutes; unsorted rows and several games work', () => {
  const rows = [row('a', '2026-05-01', 80), row('b', '2026-03-01', 10), row('a', '2025-05-01', 100), row('b', '2026-04-01', 25)]
  expect(minutesInRange(rows, '2026-01-01', '2026-12-31')).toEqual(new Map([['b', 15]]))
})
