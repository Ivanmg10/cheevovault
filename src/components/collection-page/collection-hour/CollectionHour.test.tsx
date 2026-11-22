import { render, screen } from '@testing-library/react'
import CollectionHour from './CollectionHour'
import { hourSlots } from '@/utils/collectionCharts'
import type { PerfectGame } from '@/utils/perfectGames'

const game = (id: number): PerfectGame => ({ key: `ra:${id}`, source: 'ra', id, title: `G${id}`, subtitle: '', hardcore: true })
const GAMES = [game(1), game(2), game(3)]

test('the busiest slot in the figure and the accent, a bar per three hours, said whole to a screen reader', () => {
  const dates = new Map([['ra:1', '2026-03-09 22:10:00'], ['ra:2', '2026-03-09 23:30:00'], ['ra:3', '2026-03-09 08:00:00']])
  const { container } = render(<CollectionHour slots={hourSlots(GAMES, dates, 'UTC')} count={4} />)
  expect(screen.getByText('2 of 3')).toBeInTheDocument()
  expect(screen.getByText('between 21 and 24 h')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: /Games at 100 % by hour of the day: 0 to 3 h: 0, 3 to 6 h: 0, 6 to 9 h: 1,/ })).toBeInTheDocument()
  const bars = [...container.querySelectorAll('span[style*="height"]')]
  expect(bars.map((b) => b.className.includes('bg-accent'))).toEqual([false, false, false, false, false, false, false, true])
  expect(screen.getByText('Of 3 of your 4 games: those with a saved time of completion.')).toBeInTheDocument()
})

test('with no time known it says when it will show', () => {
  render(<CollectionHour slots={hourSlots(GAMES, new Map(), 'UTC')} count={3} />)
  expect(screen.getByText('It will show with your first game at 100 %')).toBeInTheDocument()
})
