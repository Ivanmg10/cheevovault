import { render, screen } from '@testing-library/react'
import CollectionHours from './CollectionHours'
import { hoursOf } from '@/utils/collectionCharts'
import type { PerfectGame } from '@/utils/perfectGames'

const game = (source: PerfectGame['source'], id: number, title: string): PerfectGame => ({ key: `${source}:${id}`, source, id, title, subtitle: '', hardcore: false })
const GAMES = [game('steam', 1, 'Fallout 4'), game('psn', 2, 'Jak 3'), game('ra', 3, 'Zelda'), game('steam', 4, 'Unplayed')]
const draw = (minutes: [string, number][], over: Partial<Parameters<typeof CollectionHours>[0]> = {}) =>
  render(<CollectionHours hours={hoursOf(GAMES, new Map(minutes))} loading={false} error={false} onRetry={() => {}} {...over} />)

test('the median in the figure, the total beside it, a bar per game in its platform colour and the extremes under them', () => {
  const { container } = draw([['steam:1', 29340], ['psn:2', 840], ['ra:3', 180]])
  expect(screen.getByText('14 h', { selector: 'span.font-display' })).toBeInTheDocument()
  expect(screen.getByText('the median; 506 h in all')).toBeInTheDocument()
  const bars = [...container.querySelectorAll<HTMLElement>('span[style*="height"]')]
  expect(bars.map((b) => [...b.classList].find((c) => /^bg-/.test(c)))).toEqual(['bg-steam', 'bg-psn', 'bg-chart-2'])
  expect(screen.getByText('Fallout 4: 489 h')).toBeInTheDocument()
  expect(screen.getByText('Zelda: 3 h')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Hours of each game at 100 %: Fallout 4: 489 h, Jak 3: 14 h, Zelda: 3 h' })).toBeInTheDocument()
})

test('how many of the games have hours, never a made-up one for the rest', () => {
  draw([['steam:1', 600]])
  expect(screen.getByText(/Of 1 of your 4 games: those with saved hours/)).toBeInTheDocument()
})

test('a game of a few minutes is one hour, never zero', () => {
  draw([['steam:1', 10]])
  expect(screen.getAllByText('1 h', { selector: 'span.font-display' })).toHaveLength(1)
})

test('with no hours it says when it will show', () => {
  draw([])
  expect(screen.getByText('None yet')).toBeInTheDocument()
  expect(screen.getByText('It will show once the hours of your games are saved')).toBeInTheDocument()
})
