import { render, screen } from '@testing-library/react'
import WrapSeal from './WrapSeal'
import { useWrapEntry, type WrapEntry } from '@/context/WrapEntryContext'

jest.mock('@/context/WrapEntryContext', () => ({ useWrapEntry: jest.fn() }))

const figures = { achievements: 10, games: 3, finished: 1, covers: [] }
const entry = (over: Partial<WrapEntry>): WrapEntry => ({ year: 2026, preview: false, isLoading: false, status: { ready: true, seen: false, preview: false, figures }, ...over })

test('shows nothing outside the window (no year), while it loads, or when the wrap is not ready', () => {
  const none = [entry({ year: null, status: null }), entry({ status: null, isLoading: true }), entry({ status: { ready: false, seen: false, preview: false } })]
  for (const value of none) {
    ;(useWrapEntry as jest.Mock).mockReturnValue(value)
    const { container, unmount } = render(<WrapSeal />)
    expect(container).toBeEmptyDOMElement()
    unmount()
  }
})

test('is a real link to the year wrap, named in words, with both labels (desktop and phone)', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue(entry({}))
  render(<WrapSeal />)
  const link = screen.getByRole('link', { name: /Your 2026 in CheevoVault/ })
  expect(link).toHaveAttribute('href', '/wrap/2026')
  expect(link).toHaveClass('tap-target')
  // "Your 2026" from sm, "2026" alone on a phone.
  expect(screen.getByText('Your 2026')).toHaveClass('hidden', 'sm:inline')
  expect(screen.getByText('2026')).toHaveClass('sm:hidden')
})

test('carries its own year colours, since it lives outside the wrap page', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue(entry({ year: 2027 }))
  render(<WrapSeal />)
  const link = screen.getByRole('link')
  expect(link).toHaveClass('wrap-root')
  expect(link.style.getPropertyValue('--wrap-a')).toBe('#ff6fae')
})

test('until the story is seen it pulses a dot and says it is new; once seen, neither', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue(entry({}))
  const unseen = render(<WrapSeal />)
  expect(unseen.container.querySelector('.animate-pulse')).toBeInTheDocument()
  expect(screen.getByRole('link')).toHaveAccessibleName(/New\.$/)
  unseen.unmount()

  ;(useWrapEntry as jest.Mock).mockReturnValue(entry({ status: { ready: true, seen: true, preview: false, figures } }))
  const seen = render(<WrapSeal />)
  expect(seen.container.querySelector('.animate-pulse')).toBeNull()
  expect(screen.getByRole('link')).not.toHaveAccessibleName(/New\.$/)
  seen.unmount()
})

test('leans like the level and the streak with the text upright, and the dot stands still under reduced motion', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue(entry({}))
  const { container } = render(<WrapSeal />)
  // The lean is one plate's own pseudo-element (SLANT_PLATE), tinted in the year's pair, at the streak tag's height: no
  // element is skewed, so the text stays upright (two stacked plates for a 1.5px frame aliased into jagged edges).
  expect(container.querySelectorAll('.isolate')).toHaveLength(1)
  expect(container.querySelector('.isolate')).toHaveClass('before:wrap-tag', 'h-[1.5rem]')
  expect(container.querySelector('.skew-x-\\(--slant\\)')).toBeNull()
  expect(container.querySelector('.animate-pulse')).toHaveClass('motion-reduce:animate-none')
})
