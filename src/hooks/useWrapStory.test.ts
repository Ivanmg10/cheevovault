import { act, renderHook } from '@testing-library/react'
import { CURTAIN_MS, CURTAIN_SWAP_MS } from '@/hooks/useWelcomeSteps'
import type { WrapScreen } from '@/utils/wrapStory'
import { useWrapStory } from './useWrapStory'

let mockReduced = false
jest.mock('framer-motion', () => ({ useReducedMotion: () => mockReduced }))

const screens: WrapScreen[] = [
  { key: 'intro', id: 'intro', act: 'year' },
  { key: 'total', id: 'total', act: 'year' },
  { key: 'goty-achievements', id: 'goty-achievements', act: 'games' },
  { key: 'chapter:ra', id: 'chapter', act: 'platforms', source: 'ra' },
  { key: 'ra-top:ra', id: 'ra-top', act: 'platforms', source: 'ra' },
]

beforeEach(() => {
  mockReduced = false
  jest.useFakeTimers()
})
afterEach(() => jest.useRealTimers())

test('starts on the first screen and moves one at a time inside an act, with no curtain', () => {
  const { result } = renderHook(() => useWrapStory(screens))
  expect(result.current.screen.key).toBe('intro')
  act(() => result.current.next())
  expect(result.current.screen.key).toBe('total')
  expect(result.current.transition).toBeNull()
  act(() => result.current.prev())
  expect(result.current.screen.key).toBe('intro')
  expect(result.current.direction).toBe('back')
})

test('crossing an act runs the curtain: the screen changes at the welcome\'s swap time and the curtain ends at its length', () => {
  const { result } = renderHook(() => useWrapStory(screens))
  act(() => result.current.goTo(1))
  act(() => result.current.next())
  expect(result.current.transition).toMatchObject({ direction: 'forward' })
  expect(result.current.screen.key).toBe('total')
  act(() => jest.advanceTimersByTime(CURTAIN_SWAP_MS))
  expect(result.current.screen.key).toBe('goty-achievements')
  expect(result.current.transition).not.toBeNull()
  act(() => jest.advanceTimersByTime(CURTAIN_MS - CURTAIN_SWAP_MS))
  expect(result.current.transition).toBeNull()
})

test('while the curtain passes, other moves are ignored', () => {
  const { result } = renderHook(() => useWrapStory(screens))
  act(() => result.current.goTo(2))
  act(() => result.current.goTo(0))
  act(() => result.current.next())
  act(() => jest.advanceTimersByTime(CURTAIN_MS))
  expect(result.current.screen.key).toBe('goty-achievements')
})

test('with reduced motion every move is at once, with no curtain', () => {
  mockReduced = true
  const { result } = renderHook(() => useWrapStory(screens))
  act(() => result.current.goTo(3))
  expect(result.current.screen.key).toBe('chapter:ra')
  expect(result.current.transition).toBeNull()
})

test('the ends hold: nothing before the first, nothing after the last, and the end is known', () => {
  const { result } = renderHook(() => useWrapStory(screens))
  act(() => result.current.prev())
  expect(result.current.index).toBe(0)
  act(() => result.current.goTo(4))
  act(() => jest.advanceTimersByTime(CURTAIN_MS))
  expect(result.current.atEnd).toBe(true)
  act(() => result.current.next())
  expect(result.current.index).toBe(4)
})

test('leaving mid-curtain stops its timers', () => {
  const { result, unmount } = renderHook(() => useWrapStory(screens))
  act(() => result.current.goTo(2))
  unmount()
  expect(() => jest.advanceTimersByTime(CURTAIN_MS)).not.toThrow()
})
