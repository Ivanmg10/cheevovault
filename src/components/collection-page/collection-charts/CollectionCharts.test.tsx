import { render, screen, within } from '@testing-library/react'
import CollectionCharts from './CollectionCharts'
import { CHART_GRID, CHART_LAST } from './chartGrid'
import { agesOf, consolesOf, hardestOf, hoursOf, hourSlots, monthTotals, yearsBySource } from '@/utils/collectionCharts'
import { en } from '@/translations/en'
import type { CollectionChartsData } from '@/hooks/useCollectionCharts'

const charts = (over: Partial<CollectionChartsData> = {}): CollectionChartsData => ({
  hours: hoursOf([], new Map()),
  hardest: hardestOf([], null),
  slots: hourSlots([], new Map()),
  consoles: consolesOf([]),
  split: yearsBySource([], 2026),
  months: monthTotals([]),
  ages: agesOf([], null),
  count: 0,
  hoursRead: { isLoading: false, error: false, refetch: jest.fn() },
  factsRead: { isLoading: false, error: false, refetch: jest.fn() },
  ...over,
})

test('seven cards under one heading, each with its title, even when there is nothing yet (a section keeps its place)', () => {
  render(<CollectionCharts charts={charts()} />)
  const section = screen.getByRole('region', { name: en.collectionPage.charts.title })
  const c = en.collectionPage.charts
  for (const title of [c.hours.title, c.hardest.title, c.hour.title, c.consoles.title, c.years.title, c.months.title, c.age.title]) {
    expect(within(section).getByRole('heading', { level: 2, name: title })).toBeInTheDocument()
  }
})

test('the grid fills with seven cards: the last takes two columns', () => {
  const { container } = render(<CollectionCharts charts={charts()} />)
  const cards = container.querySelector(`.${CHART_GRID.split(' ')[0]}`)!.children
  expect(cards).toHaveLength(7)
  expect(cards[6]).toHaveClass(...CHART_LAST.split(' '))
  expect(cards[5]).not.toHaveClass(...CHART_LAST.split(' '))
})

test('a failed read of the hours or of the kept facts is only its own cards', () => {
  const refetch = jest.fn()
  render(<CollectionCharts charts={charts({ factsRead: { isLoading: false, error: true, refetch } })} />)
  const buttons = screen.getAllByRole('button')
  expect(buttons).toHaveLength(2)
  buttons[0].click()
  expect(refetch).toHaveBeenCalled()
})
