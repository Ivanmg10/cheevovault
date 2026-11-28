import { fireEvent, render, screen } from '@testing-library/react'
import CollectionMonths from './CollectionMonths'
import { monthTotals } from '@/utils/collectionCharts'
import type { DatedGame } from '@/utils/collectionStats'

jest.mock('@/components/game-icon/GameIcon', () => ({ __esModule: true, default: ({ id }: { id: number }) => <span data-testid={`icon-${id}`} /> }))

const at = (id: number, day: string): DatedGame => ({ game: { key: `ra:${id}`, source: 'ra', id, title: `G${id}`, subtitle: '', hardcore: true }, day })

test('a bar per month adding up the years, the months with the most in the figure and the accent', () => {
  const { container } = render(<CollectionMonths months={monthTotals([at(1, '2025-04-01'), at(2, '2026-04-09'), at(3, '2026-07-02'), at(4, '2025-07-02'), at(5, '2026-09-02')])} />)
  expect(screen.getByText('april and july')).toBeInTheDocument()
  expect(screen.getByText('2 in each, adding up the years')).toBeInTheDocument()
  expect(screen.getByRole('group', { name: /Games at 100 % by month of the year: January: 0, February: 0, March: 0, April: 2,/ })).toBeInTheDocument()
  const accent = [...container.querySelectorAll('span[style*="height"]')].map((b) => b.className.includes('bg-accent'))
  expect(accent).toEqual([false, false, false, true, false, false, true, false, false, false, false, false])
})

test('a single top month reads as one', () => {
  render(<CollectionMonths months={monthTotals([at(1, '2025-04-01'), at(2, '2026-04-09'), at(3, '2026-07-02')])} />)
  expect(screen.getByText('2 in that month, adding up the years')).toBeInTheDocument()
})

test('with no game there is no top month', () => {
  render(<CollectionMonths months={monthTotals([])} />)
  expect(screen.getByText('No games at 100% yet')).toBeInTheDocument()
})

test('a month tells its name, its count and up to three of its games with their day, newest first, then the rest', () => {
  const list = [at(1, '2024-04-01'), at(2, '2025-04-09'), at(3, '2025-04-20'), at(4, '2026-04-02'), at(5, '2026-07-02')]
  render(<CollectionMonths months={monthTotals(list)} />)
  fireEvent.focus(screen.getByRole('img', { name: 'April: 4' }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('April')
  expect(tip).toHaveTextContent('4 games')
  expect([...tip.querySelectorAll('li')].map((li) => li.textContent)).toEqual([expect.stringMatching(/^G4Apr 2/), expect.stringMatching(/^G3Apr 20/), expect.stringMatching(/^G2Apr 9/)])
  expect(tip).toHaveTextContent('+1')
})

test('it is there on the keyboard and gone on blur, for a month with none too', () => {
  render(<CollectionMonths months={monthTotals([at(1, '2025-04-01')])} />)
  const empty = screen.getByRole('img', { name: 'May: 0' })
  expect(empty).toHaveAttribute('tabindex', '0')
  fireEvent.focus(empty)
  expect(screen.getByRole('tooltip')).toHaveTextContent('0 games')
  fireEvent.blur(empty)
  expect(screen.queryByRole('tooltip')).toBeNull()
})
