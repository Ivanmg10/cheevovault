import { render } from '@testing-library/react'
import WrapCover from './WrapCover'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

const ratio = (el: Element | null) => (el as HTMLElement).style.aspectRatio

test('a cover holds its natural ratio while its picture comes: RA by console, Steam portrait, Sony and IGDB 3:4', () => {
  const ra = render(<WrapCover game={{ source: 'ra', id: 1, console: 'Game Boy Advance', art: null }} />)
  expect(ratio(ra.container.firstElementChild)).toBe('1')
  const psp = render(<WrapCover game={{ source: 'ra', id: 2, console: 'PlayStation Portable', art: null }} />)
  expect(ratio(psp.container.firstElementChild)).toBe('0.57')
  const steam = render(<WrapCover game={{ source: 'steam', id: 3, console: null, art: null }} />)
  expect(Number(ratio(steam.container.firstElementChild))).toBeCloseTo(2 / 3)
  const psn = render(<WrapCover game={{ source: 'psn', id: 4, console: 'PS4', art: 'https://img/p.png' }} />)
  expect(ratio(psn.container.firstElementChild)).toBe('0.75')
  expect(psn.container.querySelector('img')).toHaveAttribute('src', 'https://img/p.png')
})

test('its height is the caller\'s, and it never shrinks in a row', () => {
  const { container } = render(<WrapCover game={{ source: 'steam', id: 3, console: null, art: null }} className="h-40" />)
  expect(container.firstElementChild).toHaveClass('h-40', 'shrink-0')
})
