import { act, renderHook } from '@testing-library/react'
import { useOverflowTip } from './useOverflowTip'

test('only shows clipped lines, follows the pointer and hides on leave', () => {
  const { result } = renderHook(useOverflowTip)
  const row = document.createElement('button')
  row.innerHTML = '<span class="truncate"></span><span class="truncate"></span>'
  const event = { currentTarget: row, clientX: 10, clientY: 20 }
  act(() => result.current.handlers.onMouseEnter(event))
  expect(result.current.tip).toBeNull()
  Object.defineProperty(row.lastElementChild, 'scrollWidth', { value: 100 })
  act(() => result.current.handlers.onMouseEnter(event))
  expect(result.current.tip).toEqual({ x: 10, y: 20 })
  act(() => result.current.handlers.onMouseMove({ ...event, clientX: 30 }))
  expect(result.current.tip).toEqual({ x: 30, y: 20 })
  act(() => result.current.handlers.onMouseLeave())
  expect(result.current.tip).toBeNull()
})

test('anchors clipped text at the top right on focus and hides on blur', () => {
  const { result } = renderHook(useOverflowTip)
  const row = document.createElement('button')
  row.innerHTML = '<span class="truncate"></span>'
  row.getBoundingClientRect = () => new DOMRect(10, 20, 50, 40)
  act(() => result.current.handlers.onFocus({ currentTarget: row }))
  expect(result.current.tip).toBeNull()
  Object.defineProperty(row.firstElementChild, 'scrollWidth', { value: 100 })
  act(() => result.current.handlers.onFocus({ currentTarget: row }))
  expect(result.current.tip).toEqual({ x: 60, y: 20 })
  act(() => result.current.handlers.onBlur())
  expect(result.current.tip).toBeNull()
})
