import { fireEvent, render, screen } from '@testing-library/react'
import CollectionAge from './CollectionAge'
import { agesOf } from '@/utils/collectionCharts'
import type { DatedGame } from '@/utils/collectionStats'

jest.mock('@/components/game-icon/GameIcon', () => ({ __esModule: true, default: ({ id }: { id: number }) => <span data-testid={`icon-${id}`} /> }))

const at = (id: number, day = '2026-01-01'): DatedGame => ({ game: { key: `ra:${id}`, source: 'ra', id, title: `G${id}`, subtitle: '', hardcore: true }, day })
const draw = (years: Record<string, number> | null, over: Partial<Parameters<typeof CollectionAge>[0]> = {}) =>
  render(<CollectionAge ages={agesOf([at(1), at(2), at(3), at(4)], years)} loading={false} error={false} onRetry={() => {}} {...over} />)

test('the median age in the figure, bars in steps of five years, how many games have a known year', () => {
  const { container } = draw({ 'ra:1': 1996, 'ra:2': 2024, 'ra:3': 1980 })
  expect(screen.getByText('30 years')).toBeInTheDocument()
  expect(screen.getByRole('group', { name: /Games by age when finished: 0 to 4 years: 1, 5 to 9 years: 0,.*30 years or more: 2/ })).toBeInTheDocument()
  expect(screen.getByText('30+')).toBeInTheDocument()
  expect(screen.getByText(/Of 3 of your 4 games: those with a known release year/)).toBeInTheDocument()
  expect(container.querySelectorAll('span[style*="height"].bg-accent')).toHaveLength(1)
})

test('with no year known it says so and when it will show', () => {
  draw(null)
  expect(screen.getByText('It will show once the release years of your games are known')).toBeInTheDocument()
  expect(screen.getByText(/Of 0 of your 4 games/)).toBeInTheDocument()
})

test('a failed read offers to ask again', () => {
  const onRetry = jest.fn()
  draw(null, { error: true, onRetry })
  screen.getByRole('button').click()
  expect(onRetry).toHaveBeenCalled()
})

test('a step tells its years, its count and its games with the year they came out and the year they got to 100 %', () => {
  draw({ 'ra:1': 1996, 'ra:2': 2024, 'ra:3': 1980 })
  fireEvent.focus(screen.getByRole('img', { name: '30 years or more: 2' }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('30+ years')
  expect(tip).toHaveTextContent('2 games')
  expect(tip).toHaveTextContent('1996 → 2026')
  expect(tip).toHaveTextContent('1980 → 2026')
})
