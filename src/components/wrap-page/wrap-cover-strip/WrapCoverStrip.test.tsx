import { fireEvent, render } from '@testing-library/react'
import type { WrapArt } from '@/utils/wrapYear'
import WrapCoverStrip from './WrapCoverStrip'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

// Steam covers are 2:3: at 100 px tall each is 66.7 px wide, and the gap is 10.
const games: WrapArt[] = Array.from({ length: 8 }, (_, i) => ({ source: 'steam', id: i + 1, title: `G${i}`, console: null, art: null }))

function widths(height: number, box: number) {
  const h = jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(height)
  const w = jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(box)
  return () => {
    h.mockRestore()
    w.mockRestore()
  }
}

test('shows the covers that fit whole, in one line: never more, so none is cut and none is alone on a second row', () => {
  const restore = widths(100, 390)
  const { container } = render(<WrapCoverStrip games={games} height="h-24" />)
  // 66.7 * n + 10 * (n - 1) <= 390: five fit (5 * 66.7 + 40 = 373).
  expect(container.querySelectorAll('li')).toHaveLength(5)
  expect(container.firstElementChild).toHaveClass('flex-nowrap', 'overflow-hidden', 'gap-2.5')
  restore()
})

test('a wider box shows more, a narrow one at least one, and every one has the same height', () => {
  let restore = widths(100, 1000)
  const wide = render(<WrapCoverStrip games={games} height="h-24" />)
  expect(wide.container.querySelectorAll('li')).toHaveLength(8)
  restore()
  restore = widths(100, 30)
  const narrow = render(<WrapCoverStrip games={games} height="h-24" />)
  expect(narrow.container.querySelectorAll('li')).toHaveLength(1)
  restore()
  expect([...wide.container.querySelectorAll('li > span')].every((c) => c.classList.contains('h-24'))).toBe(true)
})

test('is decorative, and the row sits where it is told', () => {
  const { container } = render(<WrapCoverStrip games={games.slice(0, 2)} height="h-24" justify="justify-end" />)
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  expect(container.firstElementChild).toHaveClass('justify-end')
})

test('the real ratio of a loaded cover is what the row fits: wider pictures make room for fewer covers', () => {
  const restore = widths(100, 390)
  const { container } = render(<WrapCoverStrip games={games} height="h-24" />)
  expect(container.querySelectorAll('li')).toHaveLength(5)
  // Each real picture is 1:1 (100 px wide at 100 px tall): 100 * n + 10 * (n - 1) <= 390 leaves three.
  for (const img of container.querySelectorAll('img')) {
    Object.defineProperty(img, 'naturalWidth', { value: 300, configurable: true })
    Object.defineProperty(img, 'naturalHeight', { value: 300, configurable: true })
    fireEvent.load(img)
  }
  expect(container.querySelectorAll('li')).toHaveLength(3)
  restore()
})
