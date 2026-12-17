import { act, renderHook } from '@testing-library/react'
import { measureHeatmapGrid, useHeatmapGrid, HEATMAP_GAP, HEATMAP_MAX_DAYS, UNMEASURED } from './useHeatmapGrid'

// A Wednesday, so the current week still has three days to run.
const WEDNESDAY = 3

test('an unmeasured box asks for no grid at all', () => {
  expect(measureHeatmapGrid(0, WEDNESDAY)).toEqual(UNMEASURED)
  expect(measureHeatmapGrid(-1, WEDNESDAY)).toEqual(UNMEASURED)
})

test.each([
  [87, 6, 12],
  [330, 22, 12],
  [637, 42, 12],
  [1064, 53, 17],
  [1490, 53, 25],
  [2000, 53, 28],
])('%i px fits %i weeks of %i px square days', (width, weeks, cell) => {
  const grid = measureHeatmapGrid(width, WEDNESDAY)
  expect(grid).toMatchObject({ weeks, cell, cellWidth: cell })
  expect(grid.weeks * grid.cellWidth + (grid.weeks - 1) * HEATMAP_GAP).toBeLessThanOrEqual(width)
  expect(grid.days).toBeLessThanOrEqual(HEATMAP_MAX_DAYS)
})

test('the last column is the current week, so the count stops short by its rest', () => {
  const { weeks, days } = measureHeatmapGrid(600, WEDNESDAY)
  expect(days).toBe(weeks * 7 - 3)
})

test('on a Saturday the last column is full and no day is left out', () => {
  const { weeks, days } = measureHeatmapGrid(600, 6)
  expect(days).toBe(weeks * 7)
})

test('never asks for more history than is fetched', () => {
  const { days } = measureHeatmapGrid(4000, WEDNESDAY)
  expect(days).toBe(HEATMAP_MAX_DAYS)
})

test('the grid follows the width and ignores height-only resizes', () => {
  let resize!: () => void
  const observer = jest.spyOn(global, 'ResizeObserver').mockImplementation((callback) => {
    resize = () => callback([], instance)
    const instance = { observe: jest.fn(), unobserve: jest.fn(), disconnect: jest.fn() }
    return instance
  })
  const box = document.createElement('div')
  const ref = { current: box }
  Object.defineProperty(box, 'clientWidth', { configurable: true, value: 330 })
  Object.defineProperty(box, 'clientHeight', { configurable: true, value: 144 })
  try {
    const { result } = renderHook(() => useHeatmapGrid(ref))
    const initial = result.current
    expect(initial).toEqual(measureHeatmapGrid(330, new Date().getDay()))

    Object.defineProperty(box, 'clientHeight', { value: 300 })
    act(resize)
    expect(result.current).toBe(initial)

    Object.defineProperty(box, 'clientWidth', { value: 1064 })
    act(resize)
    expect(result.current).toMatchObject({ weeks: 53, cell: 17 })
  } finally {
    observer.mockRestore()
  }
})
