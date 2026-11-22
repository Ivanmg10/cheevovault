import { render, screen } from '@testing-library/react'
import CollectionMonths from './CollectionMonths'
import { monthTotals } from '@/utils/collectionCharts'
import type { DatedGame } from '@/utils/collectionStats'

const at = (id: number, day: string): DatedGame => ({ game: { key: `ra:${id}`, source: 'ra', id, title: `G${id}`, subtitle: '', hardcore: true }, day })

test('a bar per month adding up the years, the months with the most in the figure and the accent', () => {
  const { container } = render(<CollectionMonths months={monthTotals([at(1, '2025-04-01'), at(2, '2026-04-09'), at(3, '2026-07-02'), at(4, '2025-07-02'), at(5, '2026-09-02')])} />)
  expect(screen.getByText('april and july')).toBeInTheDocument()
  expect(screen.getByText('2 in each, adding up the years')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: /Games at 100 % by month of the year: January: 0, February: 0, March: 0, April: 2,/ })).toBeInTheDocument()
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
