import { act, renderHook } from '@testing-library/react'
import { useFitRows } from './useFitRows'

const original = globalThis.ResizeObserver
const observe = jest.fn()
const disconnect = jest.fn()
let resize: () => void

beforeEach(() => {
  jest.clearAllMocks()
  globalThis.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      resize = () => callback([], this)
    }
    observe = observe
    disconnect = disconnect
    unobserve() {}
  }
})

afterEach(() => {
  globalThis.ResizeObserver = original
})

function list(height: number, bottoms: number[]) {
  const box = document.createElement('div')
  Object.defineProperty(box, 'clientHeight', { get: () => height })
  let top = 0
  for (const bottom of bottoms) {
    const row = document.createElement('div')
    Object.defineProperties(row, {
      offsetTop: { value: top },
      offsetHeight: { value: bottom - top, configurable: true },
    })
    box.append(row)
    top = bottom + 6
  }
  return box
}

test('uses actual row bottoms including gaps, allowing half a pixel of rounding', () => {
  const { result, unmount } = renderHook(() => useFitRows<HTMLDivElement>(2))
  expect(result.current.slice(1)).toEqual([2, 0])
  const box = list(261, [80, 175.25, 261.5, 356])
  act(() => result.current[0](box))
  expect(result.current.slice(1)).toEqual([3, 175.25])
  for (const element of [box, ...box.children]) expect(observe).toHaveBeenCalledWith(element)

  Object.defineProperty(box.children[2], 'offsetHeight', { value: 81 })
  act(() => resize())
  expect(result.current.slice(1)).toEqual([2, 175.25])
  disconnect.mockClear()
  unmount()
  expect(disconnect).toHaveBeenCalled()
})

test('re-observes changed children and measures the replacement list even when the minimum overflows', async () => {
  const { result } = renderHook(() => useFitRows<HTMLDivElement>(2))
  const box = list(300, [80])
  act(() => result.current[0](box))
  expect(result.current.slice(1)).toEqual([2, 0])
  const added = list(300, [175, 270]).children
  observe.mockClear()
  await act(async () => { box.append(...added) })
  expect(result.current.slice(1)).toEqual([3, 175])
  for (const row of box.children) expect(observe).toHaveBeenCalledWith(row)
  await act(async () => { box.replaceChildren() })
  expect(result.current.slice(1)).toEqual([2, 0])
  act(() => result.current[0](list(100, [89, 184, 279])))
  expect(result.current.slice(1)).toEqual([2, 184])
})
