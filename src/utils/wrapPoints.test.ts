import { wrapPoints } from './wrapPoints'

test('the year months add up, per month and per platform; other years and empty rows are left out', () => {
  const rows = [
    { source: 'ra', start: '2026-01-01', points: 100 },
    { source: 'steam', start: '2026-01-01', points: 50 },
    { source: 'ra', start: '2026-12-01', points: 10 },
    { source: 'ra', start: '2025-12-01', points: 999 },
    { source: 'psn', start: '2026-05-01', points: 0 },
  ]
  expect(wrapPoints(2026, rows)).toEqual({ total: 160, bySource: { ra: 110, steam: 50 }, months: [150, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10] })
})

test('no rows is a year of zeros', () => {
  expect(wrapPoints(2026, []).total).toBe(0)
})
