import { render, screen, fireEvent } from '@testing-library/react'
import RecentGamesList from './RecentGamesList'
import { useSteamGamesData } from '@/context/SteamGamesDataContext'
import { usePsnGamesData } from '@/context/PsnGamesDataContext'
import { en } from '@/translations/en'

jest.mock('@/context/SteamGamesDataContext', () => ({ useSteamGamesData: jest.fn() }))
jest.mock('@/context/PsnGamesDataContext', () => ({ usePsnGamesData: jest.fn() }))
jest.mock('@/components/steam/steam-game-item/SteamGameItem', () => ({
  __esModule: true,
  default: ({ game, expanded, onToggle }: { game: { title: string }; expanded: boolean; onToggle: () => void }) => (
    <button onClick={onToggle} aria-expanded={expanded}>
      {game.title}
    </button>
  ),
}))

const refetch = jest.fn()
const PSN_IDLE = { isLinked: true, library: [], libraryLoading: false, libraryError: null, refetch: jest.fn() }

function setContext(overrides: Record<string, unknown> = {}) {
  ;(useSteamGamesData as jest.Mock).mockReturnValue({
    isLinked: true,
    recent: [
      { id: 1, title: 'Portal 2' },
      { id: 2, title: 'Hades' },
    ],
    recentLoading: false,
    recentError: null,
    refetch,
    ...overrides,
  })
}

beforeEach(() => {
  jest.clearAllMocks()
  ;(usePsnGamesData as jest.Mock).mockReturnValue(PSN_IDLE)
  setContext()
})

test('lists recent Steam games under a heading', () => {
  render(<RecentGamesList />)
  expect(screen.getByRole('heading', { name: en.cards.recentlyPlayed })).toHaveClass('sr-only')
  expect(screen.getByRole('button', { name: 'Portal 2' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Hades' })).toBeInTheDocument()
})

test('caps the list at seven games', () => {
  setContext({ recent: Array.from({ length: 12 }, (_, i) => ({ id: i, title: `G${i}` })) })
  render(<RecentGamesList />)
  expect(screen.getAllByRole('button')).toHaveLength(7)
})

test('keeps one game expanded at a time', () => {
  render(<RecentGamesList />)
  const portal = screen.getByRole('button', { name: 'Portal 2' })
  const hades = screen.getByRole('button', { name: 'Hades' })

  fireEvent.click(portal)
  expect(portal.getAttribute('aria-expanded')).toBe('true')

  fireEvent.click(hades)
  expect(portal.getAttribute('aria-expanded')).toBe('false')
  expect(hades.getAttribute('aria-expanded')).toBe('true')

  fireEvent.click(hades)
  expect(hades.getAttribute('aria-expanded')).toBe('false')
})

test('shows a busy skeleton while loading', () => {
  setContext({ recentLoading: true, recent: [] })
  const { container } = render(<RecentGamesList />)
  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
})

test('keeps the skeleton while PSN loads, even with Steam games already in', () => {
  (usePsnGamesData as jest.Mock).mockReturnValue({ ...PSN_IDLE, libraryLoading: true })
  const { container } = render(<RecentGamesList />)
  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
  expect(screen.queryByRole('button', { name: 'Portal 2' })).not.toBeInTheDocument()
})

test('announces an error with a retry', () => {
  setContext({ recentError: 'boom', recent: [] })
  render(<RecentGamesList />)

  expect(screen.getByRole('alert')).toHaveTextContent(en.steam.gamesError)
  fireEvent.click(screen.getByRole('button', { name: en.steam.retry }))
  expect(refetch).toHaveBeenCalledTimes(1)
})

test('shows an empty state with nothing recent', () => {
  setContext({ recent: [] })
  render(<RecentGamesList />)
  expect(screen.getByText(en.steam.recentEmpty)).toBeInTheDocument()
})
