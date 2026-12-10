import { fireEvent, render, screen } from '@testing-library/react'
import MainPageMonthCompare from './MainPageMonthCompare'
import { en } from '@/translations/en'
import type { RecentAchievement } from '@/types/types'

const at = (local: Date, GameID = 1) => ({ Date: local.toISOString().replace('T', ' ').slice(0, 19), GameID }) as RecentAchievement

beforeEach(() => {
  jest.useFakeTimers()
  jest.setSystemTime(new Date(2026, 9, 17, 12))
})
afterEach(() => jest.useRealTimers())

test('this month so far against the same days of last month, with the change of each', () => {
  const list = [at(new Date(2026, 9, 2), 1), at(new Date(2026, 9, 3), 2), at(new Date(2026, 9, 3), 2), at(new Date(2026, 8, 4), 3)]
  render(<MainPageMonthCompare achievements={list} />)
  expect(screen.getByText(en.cards.monthCompare)).toBeInTheDocument()
  expect(screen.getByText(/^vs Sep 1/)).toBeInTheDocument()
  const tile = (label: string) => screen.getByText(label).closest('div')!
  expect(tile(en.cards.monthUnlocks)).toHaveTextContent('3+2')
  expect(tile(en.cards.monthGames)).toHaveTextContent('2+1')
  expect(tile(en.cards.monthDays)).toHaveTextContent('2+1')
})

test('says the pace in words and draws it: so far this month against the whole of the last', () => {
  const list = [at(new Date(2026, 9, 2)), at(new Date(2026, 9, 3)), at(new Date(2026, 8, 4)), at(new Date(2026, 8, 28))]
  const { container } = render(<MainPageMonthCompare achievements={list} />)
  expect(screen.getByText('This month so far: 2 achievements; September as a whole had 2.')).toBeInTheDocument()
  expect(screen.getByText('Today, day 17: 2')).toBeInTheDocument()
  expect(screen.getByText('September: 2')).toBeInTheDocument()
  expect(screen.getByText('September, the whole month')).toBeInTheDocument()
  expect(container.querySelectorAll('polyline')).toHaveLength(2)
})

test('a figure that did not move says so in words', () => {
  render(<MainPageMonthCompare achievements={[at(new Date(2026, 9, 2)), at(new Date(2026, 8, 2))]} />)
  expect(screen.getByText(en.cards.monthUnlocks).closest('div')).toHaveTextContent(`1${en.cards.monthSame}`)
})

test('a month going worse says so with a minus', () => {
  render(<MainPageMonthCompare achievements={[at(new Date(2026, 8, 4)), at(new Date(2026, 8, 5))]} />)
  expect(screen.getByText(en.cards.monthUnlocks).closest('div')).toHaveTextContent('0-2')
})

test('blocks in the figures\' place while loading', () => {
  const { container } = render(<MainPageMonthCompare achievements={[]} isLoading />)
  // The line, the chart and the three figures.
  expect(container.querySelectorAll('.bg-skeleton')).toHaveLength(5)
  expect(container.querySelector('svg polyline')).toBeNull()
})

test('a day of the line looked at says both months on that day, what each added and how far apart they are', () => {
  const list = [at(new Date(2026, 9, 2)), at(new Date(2026, 9, 2)), at(new Date(2026, 9, 3)), at(new Date(2026, 8, 2))]
  render(<MainPageMonthCompare achievements={list} />)
  fireEvent.focus(screen.getByRole('img', { name: /^Day 2:/ }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('Day 2')
  expect(tip).toHaveTextContent('October: 2 (+2 that day)')
  expect(tip).toHaveTextContent('September: 1 (+1 that day)')
  expect(tip).toHaveTextContent('1 more than September by this day')
})

test('a day past today speaks only of last month', () => {
  render(<MainPageMonthCompare achievements={[at(new Date(2026, 8, 25))]} />)
  fireEvent.focus(screen.getByRole('img', { name: /^Day 25:/ }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('September: 1 (+1 that day)')
  expect(screen.getByRole('tooltip')).not.toHaveTextContent('October')
})

test('a figure looked at says both ranges and the change', () => {
  const list = [at(new Date(2026, 9, 2), 1), at(new Date(2026, 9, 3), 2), at(new Date(2026, 9, 3), 2), at(new Date(2026, 8, 4), 3), at(new Date(2026, 8, 5), 3)]
  render(<MainPageMonthCompare achievements={list} />)
  fireEvent.focus(screen.getByRole('img', { name: new RegExp(`^${en.cards.monthUnlocks}:`) }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent(/Oct 1.+17: 3/)
  expect(tip).toHaveTextContent(/Sep 1.+17: 2/)
  expect(tip).toHaveTextContent('Change: +50 %')
})
