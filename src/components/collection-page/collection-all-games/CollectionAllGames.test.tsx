import { fireEvent, render, screen, within } from '@testing-library/react'
import CollectionAllGames from './CollectionAllGames'
import { en } from '@/translations/en'
import type { PerfectGame } from '@/utils/perfectGames'

jest.mock('@/components/main-page/perfect-games-order-modal/PerfectGamesOrderModal', () => ({
  __esModule: true,
  default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div data-testid="order-modal" /> : null),
}))
jest.mock('@/components/main-page/main-page-collection/collection-tile/CollectionTile', () => ({
  __esModule: true,
  COLLECTION_GRID: 'grid',
  default: ({ game }: { game: { title: string } }) => <span>{game.title}</span>,
}))

const g = (key: string, title: string, hardcore = true): PerfectGame => {
  const [source, id] = key.split(':')
  return { key, source: source as 'ra' | 'steam', id: Number(id), title, subtitle: '', hardcore }
}
const GAMES = [g('ra:1', 'Zelda'), g('ra:2', 'Metroid', false), g('steam:620', 'Portal 2', false), g('ra:4', 'Kirby')]
const DATES = new Map([
  ['ra:1', '2025-03-01T12:00:00Z'],
  ['ra:4', '2025-03-20T12:00:00Z'],
  ['steam:620', '2026-01-10T12:00:00Z'],
])
const draw = (canSave = true) =>
  render(<CollectionAllGames games={GAMES} allGames={GAMES} dates={DATES} order={[]} onSaveOrder={canSave ? jest.fn().mockResolvedValue(undefined) : undefined} />)

beforeEach(() => window.localStorage.clear())

test('changing platform resets the chip and only offers the current platform', () => {
  const { rerender } = draw()
  fireEvent.click(screen.getByRole('button', { name: 'Steam 1' }))
  rerender(<CollectionAllGames platform="psn" games={[g('psn:9', 'Journey', false)]} allGames={GAMES} dates={DATES} order={[]} />)
  const chips = within(screen.getByRole('group', { name: en.cards.sectionCollection }))
  expect(chips.getAllByRole('button')).toHaveLength(2)
  expect(chips.getByRole('button', { name: `${en.cards.filterAll} 1`, pressed: true })).toBeInTheDocument()
  expect(chips.getByRole('button', { name: 'PlayStation 1' })).toBeInTheDocument()
  expect(screen.getByText('Journey')).toBeInTheDocument()
})

test('opens in the player\'s order with the three ways to see them, the count on the head', () => {
  draw()
  expect(screen.getByRole('heading', { level: 2, name: en.collectionPage.all.title })).toBeInTheDocument()
  expect(screen.getByRole('group', { name: en.cards.collectionView })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: en.cards.viewMyOrder })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: en.cards.viewByYear })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: en.collectionPage.all.viewMonth })).toBeInTheDocument()
  expect(within(screen.getAllByRole('list')[0]).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Zelda', 'Metroid', 'Portal 2', 'Kirby'])
  expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)
})

test('by year: a heading per year, newest first, with its games newest first and the undated last', () => {
  draw()
  fireEvent.click(screen.getByRole('button', { name: en.cards.viewByYear }))
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['2026, 1 game', '2025, 2 games', `${en.cards.undated}, 1 game`])
  const section = screen.getByRole('region', { name: '2025, 2 games' })
  expect(within(section).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Kirby', 'Zelda'])
})

test('by month: a heading per month written out, newest first', () => {
  draw()
  fireEvent.click(screen.getByRole('button', { name: en.collectionPage.all.viewMonth }))
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
    'January 2026, 1 game', 'March 2025, 2 games', `${en.cards.undated}, 1 game`,
  ])
})

test('the chosen way is remembered under the synced preference, and a new visit opens on it', () => {
  const { unmount } = draw()
  fireEvent.click(screen.getByRole('button', { name: en.collectionPage.all.viewMonth }))
  expect(window.localStorage.getItem('collection-view')).toBe('month')
  unmount()
  draw()
  expect(screen.getByRole('button', { name: en.collectionPage.all.viewMonth })).toHaveAttribute('aria-pressed', 'true')
})

test('the chips narrow it to one kind, with how many each has, in every way', () => {
  draw()
  fireEvent.click(screen.getByRole('button', { name: `${en.cards.filterRaSc} 1` }))
  expect(screen.getByText('Metroid')).toBeInTheDocument()
  expect(screen.queryByText('Zelda')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: `Steam 1` }))
  fireEvent.click(screen.getByRole('button', { name: en.cards.viewByYear }))
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['2026, 1 game'])
})

test('the order can be edited only in the player\'s order and only when it can be saved', async () => {
  draw()
  fireEvent.click(screen.getByRole('button', { name: en.cards.reorderMasteredAria }))
  expect(await screen.findByTestId('order-modal')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: en.cards.viewByYear }))
  expect(screen.queryByRole('button', { name: en.cards.reorderMasteredAria })).not.toBeInTheDocument()
})

test('without a way to save the order there is no button for it', () => {
  draw(false)
  expect(screen.queryByRole('button', { name: en.cards.reorderMasteredAria })).not.toBeInTheDocument()
})

test('no game matching says so and nothing at 100% says what will come', () => {
  const { rerender } = draw()
  fireEvent.click(screen.getByRole('button', { name: `${en.cards.filterRaHc} 2` }))
  fireEvent.click(screen.getByRole('button', { name: `Steam 1` }))
  fireEvent.click(screen.getByRole('button', { name: `${en.cards.filterRaSc} 1` }))
  rerender(<CollectionAllGames games={[]} allGames={[]} dates={new Map()} order={[]} />)
  expect(screen.getByText(en.cards.noCompletedGamesSub)).toBeInTheDocument()
})
