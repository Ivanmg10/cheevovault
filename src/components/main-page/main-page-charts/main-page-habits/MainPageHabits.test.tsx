import { fireEvent, render, screen } from '@testing-library/react'
import MainPageHabits from './MainPageHabits'
import { en } from '@/translations/en'
import type { RecentAchievement } from '@/types/types'

// Built in local time and sent as UTC, as the feed does, so the test holds in any time zone.
const at = (local: Date) => ({ Date: local.toISOString().replace('T', ' ').slice(0, 19) }) as RecentAchievement

test('says when the person plays most, with a bar per weekday and per hour', () => {
  // 2026-10-18 is a Sunday.
  const list = [18, 19, 19, 20].map((h) => at(new Date(2026, 9, 18, h)))
  const { container } = render(<MainPageHabits achievements={list} />)
  expect(screen.getByText(en.cards.habits)).toBeInTheDocument()
  expect(screen.getByText(en.cards.habitsPeak.replace('{day}', 'Sunday').replace('{from}', '18:00').replace('{to}', '21:00'))).toBeInTheDocument()
  // 7 weekdays and 24 hours, each a hit named by its numbers.
  expect(container.querySelectorAll('[data-chart-hit]')).toHaveLength(31)
  const bar = (name: string) => screen.getByRole('img', { name }).firstElementChild
  expect(bar('Sunday: 4 achievements')).toHaveClass('bg-accent')
  expect(bar('Monday: 0 achievements')).toHaveClass('bg-accent/30')
  // The busiest three hours stand out, the rest do not.
  expect(bar('19:00: 2 achievements')).toHaveClass('bg-accent')
  expect(bar('21:00: 0 achievements')).toHaveClass('bg-accent/30')
})

test('a weekday looked at says its share, its days, its average and its busiest hour', () => {
  // Two Sundays: three at 19:00 one week, one at 10:00 the next; a Monday at 09:00.
  const list = [at(new Date(2026, 9, 18, 19)), at(new Date(2026, 9, 18, 19)), at(new Date(2026, 9, 18, 19)), at(new Date(2026, 9, 25, 10)), at(new Date(2026, 9, 19, 9))]
  render(<MainPageHabits achievements={list} />)
  fireEvent.focus(screen.getByRole('img', { name: 'Sunday: 4 achievements' }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('80 % of your achievements')
  expect(tip).toHaveTextContent('Days with achievements: 2')
  expect(tip).toHaveTextContent('2.0 per day with achievements')
  expect(tip).toHaveTextContent('Busiest hour: 19:00')
})

test('an hour looked at says its share and its busiest weekday', () => {
  const list = [at(new Date(2026, 9, 18, 19)), at(new Date(2026, 9, 18, 19)), at(new Date(2026, 9, 19, 19)), at(new Date(2026, 9, 19, 9))]
  render(<MainPageHabits achievements={list} />)
  fireEvent.focus(screen.getByRole('img', { name: '19:00: 3 achievements' }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('19:00–20:00')
  expect(tip).toHaveTextContent('75 % of your achievements')
  expect(tip).toHaveTextContent('Busiest day: Sunday')
})

test('nothing unlocked yet', () => {
  render(<MainPageHabits achievements={[]} />)
  expect(screen.getByText(en.cards.noData)).toBeInTheDocument()
})

test('a placeholder while loading', () => {
  const { container } = render(<MainPageHabits achievements={[]} isLoading />)
  expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument()
})
