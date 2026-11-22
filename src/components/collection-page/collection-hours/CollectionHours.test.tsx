import { fireEvent, render, screen } from '@testing-library/react'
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
  expect(screen.getByRole('group', { name: 'Hours of each game at 100 %: Fallout 4: 489 h, Jak 3: 14 h, Zelda: 3 h' })).toBeInTheDocument()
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

test('every bar tells its game whole, its platform, its hours and the day it got to 100 %, on hover and on focus', () => {
  const long = game('steam', 9, 'The Legend of a Game with a Title Too Long to Fit under a Bar')
  const dated = [{ game: long, day: '2026-03-09' }]
  render(<CollectionHours hours={hoursOf([long, GAMES[1]], new Map([['steam:9', 600], ['psn:2', 90]]), dated)} loading={false} error={false} onRetry={() => {}} />)
  fireEvent.focus(screen.getByRole('img', { name: `${long.title}: 10 h` }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent(long.title)
  expect(tip).toHaveTextContent('10 h')
  expect(tip).toHaveTextContent('Mar 9')
  expect(tip).toHaveTextContent('Steam')
  fireEvent.blur(screen.getByRole('img', { name: `${long.title}: 10 h` }))
  fireEvent.pointerEnter(screen.getByRole('img', { name: 'Jak 3: 2 h' }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('PlayStation')
  expect(screen.getByRole('tooltip')).not.toHaveTextContent('Mar')
})
