import { render, screen } from '@testing-library/react'
import CollectionYearSplit from './CollectionYearSplit'
import { yearsBySource } from '@/utils/collectionCharts'
import type { DatedGame } from '@/utils/collectionStats'

const at = (source: DatedGame['game']['source'], id: number, day: string): DatedGame => ({ game: { key: `${source}:${id}`, source, id, title: `G${id}`, subtitle: '', hardcore: false }, day })

test('a column per year with its games stacked by platform, upright, the platform with most in the figure', () => {
  const { container } = render(<CollectionYearSplit years={yearsBySource([at('steam', 1, '2024-05-01'), at('psn', 2, '2024-06-01'), at('steam', 3, '2026-01-01')], 2026)} />)
  expect(screen.getByText('Steam', { selector: 'span.font-display' })).toBeInTheDocument()
  expect(screen.getByText('the platform with the most: 2 of 3')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Games at 100 % per year and platform: 2024: Steam 1, PlayStation 1; 2025: 0; 2026: Steam 1' })).toBeInTheDocument()
  expect(container.querySelectorAll('span.bg-steam[style]')).toHaveLength(2)
  expect(container.querySelector('[class*="skew"]')).toBeNull()
})

test('with no game it says when it will show', () => {
  render(<CollectionYearSplit years={yearsBySource([], 2026)} />)
  expect(screen.getByText('No games at 100% yet')).toBeInTheDocument()
})
