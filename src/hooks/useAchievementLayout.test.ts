import { act, renderHook } from '@testing-library/react'
import { useAchievementLayout } from './useAchievementLayout'

afterEach(() => localStorage.clear())

test('defaults to the table', () => {
  expect(renderHook(useAchievementLayout).result.current[0]).toBe('table')
})

test.each([
  ['mosaic', 'mosaic'],
  ['unknown', 'table'],
])('reads %s as %s', (saved, expected) => {
  localStorage.setItem('game-achievement-layout', saved)
  expect(renderHook(useAchievementLayout).result.current[0]).toBe(expected)
})

test('updates and remembers the chosen layout', () => {
  const { result } = renderHook(useAchievementLayout)
  act(() => result.current[1]('mosaic'))
  expect(result.current[0]).toBe('mosaic')
  expect(localStorage.getItem('game-achievement-layout')).toBe('mosaic')
})
