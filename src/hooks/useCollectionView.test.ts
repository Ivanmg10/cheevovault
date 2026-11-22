import { act, renderHook } from '@testing-library/react'
import { useCollectionView } from './useCollectionView'

beforeEach(() => window.localStorage.clear())

test('opens on the player\'s own order, and remembers a pick in the browser under the synced key', () => {
  const { result } = renderHook(() => useCollectionView())
  expect(result.current[0]).toBe('order')
  act(() => result.current[1]('month'))
  expect(result.current[0]).toBe('month')
  expect(window.localStorage.getItem('collection-view')).toBe('month')
})

test('a value that is not one of the three views falls back to the order', () => {
  window.localStorage.setItem('collection-view', 'weekly')
  const { result } = renderHook(() => useCollectionView())
  expect(result.current[0]).toBe('order')
})
