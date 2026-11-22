import { renderHook } from '@testing-library/react'
import { useWrapEntryYear } from './useWrapEntryYear'

afterEach(() => jest.useRealTimers())

const at = (iso: string) => jest.useFakeTimers({ now: new Date(iso), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate'] })

test('is null outside the window, so nothing is asked', () => {
  at('2026-07-15T12:00:00')
  expect(renderHook(() => useWrapEntryYear(false)).result.current).toBeNull()
})

test('is the year inside the window, in this browser\'s own calendar', () => {
  at('2026-12-28T12:00:00')
  expect(renderHook(() => useWrapEntryYear(false)).result.current).toBe(2026)
  at('2027-01-03T12:00:00')
  expect(renderHook(() => useWrapEntryYear(false)).result.current).toBe(2026)
})

test('with the preview on, it is the year being lived even outside the window', () => {
  at('2026-07-15T12:00:00')
  expect(renderHook(() => useWrapEntryYear(true)).result.current).toBe(2026)
})
