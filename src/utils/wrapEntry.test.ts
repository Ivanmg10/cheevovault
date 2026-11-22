import { wrapEntryYear, wrapLatestYear, wrapWindowOpen } from './wrapEntry'

const at = (iso: string) => Date.parse(iso)

test('the window opens on 25 December and runs through the whole of 6 January, in the given zone', () => {
  expect(wrapWindowOpen(at('2026-12-24T23:59:00Z'), 'UTC')).toBeNull()
  expect(wrapWindowOpen(at('2026-12-25T00:00:00Z'), 'UTC')).toBe(2026)
  expect(wrapWindowOpen(at('2027-01-06T23:59:59Z'), 'UTC')).toBe(2026)
  expect(wrapWindowOpen(at('2027-01-07T00:00:00Z'), 'UTC')).toBeNull()
})

test('the browser zone decides the day: the same instant is inside in Tokyo and outside in Los Angeles', () => {
  const instant = at('2026-12-24T16:00:00Z')
  expect(wrapWindowOpen(instant, 'Asia/Tokyo')).toBe(2026)
  expect(wrapWindowOpen(instant, 'America/Los_Angeles')).toBeNull()
  const end = at('2027-01-07T03:00:00Z')
  expect(wrapWindowOpen(end, 'America/Los_Angeles')).toBe(2026)
  expect(wrapWindowOpen(end, 'Asia/Tokyo')).toBeNull()
})

test('the year rolls over inside the window: 1 January still belongs to the year before', () => {
  expect(wrapWindowOpen(at('2026-12-31T12:00:00Z'), 'UTC')).toBe(2026)
  expect(wrapWindowOpen(at('2027-01-01T00:00:00Z'), 'UTC')).toBe(2026)
  expect(wrapWindowOpen(at('2027-12-25T00:00:00Z'), 'UTC')).toBe(2027)
})

test('a year with no colour pair has no window: before the first and after the last', () => {
  expect(wrapWindowOpen(at('2025-12-30T12:00:00Z'), 'UTC')).toBeNull()
  expect(wrapWindowOpen(at('2032-01-07T12:00:00Z'), 'UTC')).toBeNull()
  expect(wrapWindowOpen(at('2031-12-30T12:00:00Z'), 'UTC')).toBe(2031)
})

test('the middle of the year is outside the window', () => {
  expect(wrapWindowOpen(at('2026-06-15T12:00:00Z'), 'UTC')).toBeNull()
})

test('the entry year is the window\'s, or with the preview on the year being lived', () => {
  expect(wrapEntryYear(at('2026-06-15T12:00:00Z'), 'UTC', false)).toBeNull()
  expect(wrapEntryYear(at('2026-06-15T12:00:00Z'), 'UTC', true)).toBe(2026)
  expect(wrapEntryYear(at('2026-12-26T12:00:00Z'), 'UTC', false)).toBe(2026)
  expect(wrapEntryYear(at('2025-06-15T12:00:00Z'), 'UTC', true)).toBeNull()
})

test('the latest year is the newest whose 25 December has been reached', () => {
  expect(wrapLatestYear(at('2026-06-15T12:00:00Z'), 'UTC', false)).toBeNull()
  expect(wrapLatestYear(at('2026-12-25T00:00:00Z'), 'UTC', false)).toBe(2026)
  expect(wrapLatestYear(at('2027-03-01T12:00:00Z'), 'UTC', false)).toBe(2026)
  expect(wrapLatestYear(at('2027-12-26T12:00:00Z'), 'UTC', false)).toBe(2027)
  expect(wrapLatestYear(at('2040-01-01T12:00:00Z'), 'UTC', false)).toBe(2031)
})

test('with the preview on, the year being lived counts from its start', () => {
  expect(wrapLatestYear(at('2026-06-15T12:00:00Z'), 'UTC', true)).toBe(2026)
  expect(wrapLatestYear(at('2027-03-01T12:00:00Z'), 'UTC', true)).toBe(2027)
})
