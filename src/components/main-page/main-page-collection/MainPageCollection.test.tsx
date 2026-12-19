import { fireEvent, render, screen } from '@testing-library/react'
import type { SteamGameProgress } from '@/types/steam'
import { psnGameFixture } from '@/test-utils/psnFixtures'
import { en } from '@/translations/en'
import MainPageCollection from './MainPageCollection'
import { usePerfectGamesOrder } from '@/hooks/usePerfectGamesOrder'

jest.mock('@/hooks/usePerfectGamesOrder', () => ({ usePerfectGamesOrder: jest.fn() }))
jest.mock('./collection-shelf/CollectionShelf', () => ({
  __esModule: true,
  default: ({ games }: { games: { key: string }[] }) => <div data-testid="shelf">{games.map((g) => g.key).join(',')}</div>,
}))
jest.mock('./collection-grid/CollectionGrid', () => ({
  __esModule: true,
  default: ({ games }: { games: { key: string }[] }) => <div data-testid="grid">{games.map((g) => g.key).join(',')}</div>,
}))
jest.mock('@/hooks/useRaPlaytime', () => ({ useRaPlaytime: () => ({ minutes: null, isLoading: false }) }))

beforeEach(() => {
  ;(usePerfectGamesOrder as jest.Mock).mockReturnValue({ order: ['ra:2', 'ra:1'], saveOrder: jest.fn() })
})

const done = (id: number) => ({ GameID: id, Title: `G${id}`, ImageIcon: '', ConsoleID: 1, ConsoleName: 'SNES', MaxPossible: 1, NumAwarded: 1, PctWon: '1.0', HardcoreMode: '1' })

test('the cabinet on top, then the collection in the saved order beside the numbers', () => {
  render(<MainPageCollection games={[done(1), done(2)]} awards={null} />)
  expect(screen.getByTestId('shelf')).toBeInTheDocument()
  expect(screen.getByTestId('grid')).toHaveTextContent('ra:2,ra:1')
  expect(screen.getByRole('heading', { name: en.cards.yourNumbers })).toBeInTheDocument()
})

test('the Steam tile filters the grid and the shelf before its limit, then restores both', () => {
  const steam = {
    id: 620, title: 'Portal 2', maxPossible: 1, numAwarded: 1, pctWon: 100, achievementsLoaded: true,
    hasStats: true, playtimeForever: 60, lastUnlock: '2025-01-01T00:00:00Z',
  } as SteamGameProgress
  const psn = [1, 2, 3, 4, 5].map((id) => psnGameFixture({ id, pctWon: 100, completedAt: `2026-01-0${id}T00:00:00Z` }))
  render(<MainPageCollection games={[]} awards={null} steamGames={[steam]} psnGames={psn} />)
  const grid = screen.getByTestId('grid')
  const shelf = screen.getByTestId('shelf')
  const original = grid.textContent
  expect(grid).toHaveTextContent('psn:1')
  expect(grid).toHaveTextContent('steam:620')
  expect(shelf).toHaveTextContent('psn:5,psn:4,psn:3,psn:2,psn:1')

  fireEvent.click(screen.getByRole('button', { name: 'Steam', pressed: false }))
  expect(screen.getByRole('status')).toHaveTextContent('Only Steam in this section')
  expect(grid.textContent).toBe('steam:620')
  expect(shelf.textContent).toBe('steam:620')

  fireEvent.click(screen.getByRole('button', { name: 'Steam', pressed: true }))
  expect(grid.textContent).toBe(original)
  expect(shelf).toHaveTextContent('psn:5,psn:4,psn:3,psn:2,psn:1')
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})

test('while loading it holds the layout', () => {
  const { container } = render(<MainPageCollection games={[]} awards={null} isLoading />)
  expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument()
  expect(screen.queryByTestId('grid')).not.toBeInTheDocument()
})
