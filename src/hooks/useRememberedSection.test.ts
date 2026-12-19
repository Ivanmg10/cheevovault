import { act, renderHook } from '@testing-library/react'
import { useRememberedSection } from './useRememberedSection'

const open = (key: string, allowed = ['overview', 'activity']) =>
  renderHook(() => useRememberedSection(key, 'overview', allowed))

test('remembers the last section across remounts', () => {
  const first = open('own')
  act(() => first.result.current[1]('activity'))
  expect(first.result.current[0]).toBe('activity')
  first.unmount()
  expect(open('own').result.current[0]).toBe('activity')
})

test('keeps visitor and own choices separate', () => {
  const own = open('own')
  act(() => own.result.current[1]('activity'))
  expect(open('visitor').result.current[0]).toBe('overview')
})

test('ignores a section missing from the current page', () => {
  const first = open('limited')
  act(() => first.result.current[1]('activity'))
  expect(open('limited', ['overview']).result.current[0]).toBe('overview')
})
