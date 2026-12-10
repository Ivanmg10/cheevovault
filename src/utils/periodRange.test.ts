import { isClosedPeriod, periodRange, recentStarts, startedWithinYear } from './periodRange'

const at = (iso: string) => Date.parse(iso) / 1000

test('a day is 24 hours from its UTC midnight', () => {
  expect(periodRange('day', '2026-11-21')).toEqual({ from: at('2026-11-21T00:00:00Z'), to: at('2026-11-22T00:00:00Z') })
})

test('a week is seven days from its Monday', () => {
  expect(periodRange('week', '2026-11-23')).toEqual({ from: at('2026-11-23T00:00:00Z'), to: at('2026-11-30T00:00:00Z') })
})

test('a month runs to the 1st of the next, across a year end too', () => {
  expect(periodRange('month', '2026-11-01')).toEqual({ from: at('2026-11-01T00:00:00Z'), to: at('2026-12-01T00:00:00Z') })
  expect(periodRange('month', '2026-12-01')).toEqual({ from: at('2026-12-01T00:00:00Z'), to: at('2027-01-01T00:00:00Z') })
  expect(periodRange('month', '2028-02-01')).toEqual({ from: at('2028-02-01T00:00:00Z'), to: at('2028-03-01T00:00:00Z') })
})

test('a week not on a Monday, a month not on the 1st and a bad date are null', () => {
  expect(periodRange('week', '2026-11-24')).toBeNull()
  expect(periodRange('month', '2026-11-02')).toBeNull()
  expect(periodRange('day', '2026-02-30')).toBeNull()
  expect(periodRange('day', '2026-2-3')).toBeNull()
  expect(periodRange('day', 'nope')).toBeNull()
})

test('a period is closed once its end has passed', () => {
  const now = Date.parse('2026-11-25T12:00:00Z')
  expect(isClosedPeriod('day', '2026-11-24', now)).toBe(true)
  expect(isClosedPeriod('day', '2026-11-25', now)).toBe(false)
  expect(isClosedPeriod('week', '2026-11-23', now)).toBe(false)
  expect(isClosedPeriod('month', '2026-10-01', now)).toBe(true)
  expect(isClosedPeriod('week', '2026-11-24', now)).toBe(false)
})

test('a period is within the year when it started less than 365 days ago', () => {
  const now = Date.parse('2026-11-25T12:00:00Z')
  expect(startedWithinYear('2025-11-26', now)).toBe(true)
  expect(startedWithinYear('2025-11-24', now)).toBe(false)
})

test('recentStarts counts back by UTC days, Monday weeks and months, the current one last', () => {
  const now = Date.parse('2026-12-10T12:00:00Z') // a Thursday
  expect(recentStarts('day', now).slice(-2)).toEqual(['2026-12-09', '2026-12-10'])
  expect(recentStarts('day', now)).toHaveLength(30)
  expect(recentStarts('week', now).slice(-2)).toEqual(['2026-11-30', '2026-12-07'])
  expect(recentStarts('week', Date.parse('2026-12-07T00:00:00Z')).at(-1)).toBe('2026-12-07')
  expect(recentStarts('month', now)[0]).toBe('2026-01-01')
  expect(recentStarts('month', now).at(-1)).toBe('2026-12-01')
})
