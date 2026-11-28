import { fireEvent, render, screen, within } from '@testing-library/react'
import CollectionCalendar from './CollectionCalendar'
import { calendarRows, type DatedGame } from '@/utils/collectionStats'

jest.mock('@/components/game-icon/GameIcon', () => ({ __esModule: true, default: ({ id }: { id: number }) => <span data-testid={`icon-${id}`} /> }))

const at = (id: number, day: string, source: 'ra' | 'steam' = 'ra'): DatedGame => ({ game: { key: `${source}:${id}`, source, id, title: `Game ${id}`, subtitle: 'SNES', hardcore: true }, day })
const dated = [at(1, '2025-03-02'), at(2, '2025-03-20'), at(3, '2026-01-05'), at(4, '2026-01-09'), at(5, '2026-01-30', 'steam'), at(6, '2026-02-03')]
const draw = () => render(<CollectionCalendar rows={calendarRows(dated, 2026)} dated={dated} thisYear={2026} thisMonth={10} />)

test('a row per year with each month\'s count in a cell labelled with its month and year, and the year\'s total', () => {
  draw()
  const rows = screen.getAllByRole('row')
  expect(rows).toHaveLength(3)
  expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('2026')
  expect(within(rows[1]).getByRole('button', { name: 'January 2026: 3 games' })).toHaveTextContent('3')
  expect(within(rows[1]).getByRole('button', { name: 'February 2026: 1 game' })).toBeInTheDocument()
  expect(within(rows[2]).getByRole('button', { name: 'March 2025: 2 games' })).toBeInTheDocument()
  expect(rows[1]).toHaveTextContent('4')
})

test('three or more is the strongest shade, one the lightest, and a month with none is only said to a screen reader', () => {
  draw()
  expect(screen.getByRole('button', { name: 'January 2026: 3 games' }).className).toContain('bg-accent text-bg-main')
  expect(screen.getByRole('button', { name: 'February 2026: 1 game' }).className).toContain('bg-accent/30')
  expect(screen.getByText('April 2026: 0 games')).toHaveClass('sr-only')
})

test('it opens on this year\'s games, newest first, and a year or one of its months opens its own', () => {
  draw()
  expect(screen.getByRole('button', { name: '2026' })).toHaveAttribute('aria-pressed', 'true')
  const list = () => screen.getAllByRole('list').filter((l) => l.className.includes('enter-cards'))[0]
  expect(within(list()).getAllByRole('link').map((l) => l.textContent)).toEqual([
    expect.stringContaining('Game 6'), expect.stringContaining('Game 5'), expect.stringContaining('Game 4'), expect.stringContaining('Game 3'),
  ])
  expect(within(list()).getByRole('link', { name: /Game 5/ })).toHaveAttribute('href', '/steamGame/5')
  fireEvent.click(screen.getByRole('button', { name: '2025' }))
  expect(screen.getByRole('button', { name: '2025' })).toHaveAttribute('aria-pressed', 'true')
  expect(within(list()).getAllByRole('link')).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'February 2026: 1 game' }))
  expect(screen.getByRole('button', { name: '2026' })).toHaveAttribute('aria-pressed', 'true')
})

test('a year with no game says so and keeps its room', () => {
  render(<CollectionCalendar rows={calendarRows([], 2026)} dated={[]} thisYear={2026} thisMonth={10} />)
  expect(screen.getByText('No game at 100% that year')).toBeInTheDocument()
  expect(screen.getAllByRole('row')).toHaveLength(2)
})

test('the months still to come are out of reach of a screen reader', () => {
  draw()
  expect(screen.getByText('December 2026: 0 games').closest('[aria-hidden="true"]')).not.toBeNull()
  expect(screen.getByText('October 2026: 0 games').closest('[aria-hidden="true"]')).toBeNull()
})

test('a month with games tells its month, year, count and games with their day, on focus, and its click still opens the year', () => {
  draw()
  const cell = screen.getByRole('button', { name: 'January 2026: 3 games' })
  fireEvent.focus(cell)
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('January 2026')
  expect(tip).toHaveTextContent('3 games')
  expect([...tip.querySelectorAll('li')].map((li) => li.textContent)).toEqual([expect.stringMatching(/^Game 5Jan 30/), expect.stringMatching(/^Game 4Jan 9/), expect.stringMatching(/^Game 3Jan 5/)])
  fireEvent.click(screen.getByRole('button', { name: '2025' }))
  fireEvent.click(cell)
  expect(screen.getByRole('button', { name: '2026' })).toHaveAttribute('aria-pressed', 'true')
})
