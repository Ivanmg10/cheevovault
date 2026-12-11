import { fireEvent, render, screen } from '@testing-library/react'
import WrapEntryBanner from './WrapEntryBanner'
import { useWrapEntry, type WrapEntry } from '@/context/WrapEntryContext'
import { forgetUnsavedValues } from '@/hooks/useStorageValue'

jest.mock('@/context/WrapEntryContext', () => ({ useWrapEntry: jest.fn() }))
jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

const figures = {
  achievements: 2102,
  games: 64,
  finished: 11,
  covers: [{ source: 'steam' as const, id: 1, console: null, art: 'https://x/cover.png' }],
}
const entry = (over: Partial<WrapEntry> = {}): WrapEntry => ({ year: 2026, preview: false, isLoading: false, status: { ready: true, seen: false, preview: false, figures }, ...over })

beforeEach(() => {
  sessionStorage.clear()
  forgetUnsavedValues()
  ;(useWrapEntry as jest.Mock).mockReturnValue(entry())
})

test('says the year figures, its title and the way in, framed in the year colour', () => {
  const { container } = render(<WrapEntryBanner />)
  // The year is drawn in big beside the text, so the title says only that it is here (the year is read first, hidden).
  expect(screen.getByRole('heading', { name: '2026 It\'s here' })).toBeInTheDocument()
  expect(screen.getByText('Your year in CheevoVault')).toBeInTheDocument()
  expect(screen.getByText(/2,102 achievements, 64 games and 11 finished completely\./)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'See your year' })).toHaveAttribute('href', '/wrap/2026')
  expect(container.firstElementChild).toHaveClass('bg-wrap-gradient', 'enter-card')
  expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--wrap-a')).toBe('#6ff0de')
  // The year in big, its digits filled with the covers (WrapBannerYear), not a row beside the text.
  expect(container.querySelector('svg[aria-hidden="true"] image')).toBeInTheDocument()
})

test('once the story is seen the button says "Back to your year"', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue(entry({ status: { ready: true, seen: true, preview: false, figures } }))
  render(<WrapEntryBanner />)
  expect(screen.getByRole('link', { name: 'Back to your year' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'See your year' })).toBeNull()
})

test('"Not now" hides it for the browser session, and only there: nothing is sent', () => {
  const fetchSpy = jest.fn()
  global.fetch = fetchSpy as unknown as typeof fetch
  const { container } = render(<WrapEntryBanner />)
  fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
  expect(container).toBeEmptyDOMElement()
  expect(sessionStorage.getItem('wrap-banner-dismissed:2026')).toBe('1')
  expect(localStorage.getItem('wrap-banner-dismissed:2026')).toBeNull()
  expect(fetchSpy).not.toHaveBeenCalled()
})

test('stays hidden when it was dismissed earlier in the session', () => {
  sessionStorage.setItem('wrap-banner-dismissed:2026', '1')
  const { container } = render(<WrapEntryBanner />)
  expect(container).toBeEmptyDOMElement()
})

test('takes no room outside the window or without a ready wrap', () => {
  for (const value of [entry({ year: null, status: null }), entry({ status: { ready: false, seen: false, preview: false } }), entry({ status: null })]) {
    ;(useWrapEntry as jest.Mock).mockReturnValue(value)
    const { container, unmount } = render(<WrapEntryBanner />)
    expect(container).toBeEmptyDOMElement()
    unmount()
  }
})

test('holds its room, as a labelled loading state, while the status is read', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue(entry({ status: null, isLoading: true }))
  render(<WrapEntryBanner />)
  const loading = screen.getByRole('status', { name: 'Loading your year' })
  expect(loading).toHaveAttribute('aria-busy', 'true')
  expect(screen.queryByRole('link')).toBeNull()
})
