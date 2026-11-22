import { fireEvent, render } from '@testing-library/react'
import WrapCover, { coverRatio } from './WrapCover'

const mockBoxArt = jest.fn()
jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: (ids: number[]) => mockBoxArt(ids) }))

beforeEach(() => mockBoxArt.mockReturnValue({}))

const ratio = (el: Element | null) => (el as HTMLElement).style.aspectRatio

test('a cover holds its natural ratio while its picture comes: RA by console, Steam portrait, Sony and IGDB 3:4', () => {
  expect(coverRatio({ source: 'ra', console: 'Game Boy Advance' })).toBe(1)
  expect(coverRatio({ source: 'ra', console: 'PlayStation Portable' })).toBe(0.57)
  expect(coverRatio({ source: 'steam', console: null })).toBeCloseTo(2 / 3)
  expect(coverRatio({ source: 'psn', console: 'PS4' })).toBe(0.75)
  const ra = render(<WrapCover game={{ source: 'ra', id: 1, console: 'Game Boy Advance', art: null }} />)
  expect(ratio(ra.container.firstElementChild)).toBe('1')
})

test('its height is the callers, it never shrinks in a row and it clips what it holds', () => {
  const { container } = render(<WrapCover game={{ source: 'steam', id: 3, console: null, art: null }} className="h-40" />)
  expect(container.firstElementChild).toHaveClass('h-40', 'shrink-0', 'overflow-hidden')
})

test('RA tries its box art, then its icon; Steam its portrait, then its header, then the snapshot art', () => {
  mockBoxArt.mockReturnValue({ 1: 'https://ra/box.png' })
  const ra = render(<WrapCover game={{ source: 'ra', id: 1, console: 'SNES', art: 'https://ra/icon.png' }} />)
  expect(mockBoxArt).toHaveBeenCalledWith([1])
  expect(ra.container.querySelector('img')).toHaveAttribute('src', 'https://ra/box.png')
  fireEvent.error(ra.container.querySelector('img')!)
  expect(ra.container.querySelector('img')).toHaveAttribute('src', 'https://ra/icon.png')
  const steam = render(<WrapCover game={{ source: 'steam', id: 620, console: null, art: 'https://s/art.png' }} />)
  expect(steam.container.querySelector('img')?.getAttribute('src')).toContain('/620/library_600x900')
  fireEvent.error(steam.container.querySelector('img')!)
  expect(steam.container.querySelector('img')?.getAttribute('src')).toContain('/620/header')
  fireEvent.error(steam.container.querySelector('img')!)
  expect(steam.container.querySelector('img')).toHaveAttribute('src', 'https://s/art.png')
})

test('when every picture fails, or there is none, a placeholder fills the same box with a small logo, never a big one', () => {
  const { container } = render(<WrapCover game={{ source: 'psn', id: 4, console: 'PS4', art: 'https://img/p.png' }} className="h-14" />)
  fireEvent.error(container.querySelector('img')!)
  expect(container.querySelector('img')).toBeNull()
  const holder = container.firstElementChild!.firstElementChild as HTMLElement
  expect(holder).toHaveClass('size-full', 'overflow-hidden')
  expect(holder).toHaveAttribute('aria-hidden', 'true')
  expect(container.firstElementChild).toHaveClass('h-14')
  expect(ratio(container.firstElementChild)).toBe('0.75')
  const none = render(<WrapCover game={{ source: 'steam', id: 9, console: null, art: null }} />)
  fireEvent.error(none.container.querySelector('img')!)
  fireEvent.error(none.container.querySelector('img')!)
  expect(none.container.querySelector('img')).toBeNull()
  expect(none.container.querySelector('svg')).toBeInTheDocument()
})

function loadAt(img: Element, w: number, h: number) {
  Object.defineProperty(img, 'naturalWidth', { value: w, configurable: true })
  Object.defineProperty(img, 'naturalHeight', { value: h, configurable: true })
  fireEvent.load(img)
}

test('a loaded cover takes its own ratio, whole: never cropped, never letterboxed', () => {
  const onRatio = jest.fn()
  const { container } = render(<WrapCover game={{ source: 'ra', id: 1, console: 'PlayStation 2', art: 'https://ra/box.png' }} onRatio={onRatio} />)
  // The expected shape first (a PS2 box), then the picture's real one: 229 x 320.
  expect(ratio(container.firstElementChild)).toBe('0.71')
  loadAt(container.querySelector('img')!, 229, 320)
  expect(Number(ratio(container.firstElementChild))).toBeCloseTo(229 / 320)
  expect(onRatio).toHaveBeenCalledWith(229 / 320)
  expect(container.querySelector('img')).not.toHaveClass('object-cover')
})

test('a picture that fails reports nothing and the box keeps its expected shape', () => {
  const onRatio = jest.fn()
  const { container } = render(<WrapCover game={{ source: 'psn', id: 4, console: 'PS4', art: 'https://img/p.png' }} onRatio={onRatio} />)
  fireEvent.error(container.querySelector('img')!)
  expect(onRatio).not.toHaveBeenCalled()
  expect(ratio(container.firstElementChild)).toBe('0.75')
})
