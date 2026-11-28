import { fireEvent, render, screen } from '@testing-library/react'
import CollectionHours from './CollectionHours'
import { hoursOf, type HourRows } from '@/utils/collectionCharts'
import type { PerfectGame } from '@/utils/perfectGames'

const game = (source: PerfectGame['source'], id: number, title: string): PerfectGame => ({ key: `${source}:${id}`, source, id, title, subtitle: '', hardcore: false })
const GAMES = [game('steam', 1, 'Fallout 4'), game('psn', 2, 'Jak 3'), game('ra', 3, 'Zelda'), game('steam', 4, 'Unplayed')]
const DAY = '2026-11-30'
const dated = (games: PerfectGame[]) => games.map((g) => ({ game: g, day: DAY }))
const draw = (rows: HourRows | null, over: Partial<Parameters<typeof CollectionHours>[0]> = {}, games = GAMES) =>
  render(<CollectionHours hours={hoursOf(games, dated(games), rows, new Map([['psn:2', ['CUSA1']]]))} loading={false} error={false} onRetry={() => {}} {...over} />)

const KNOWN: HourRows = { 'steam:1': [['2026-11-21', 29340]], 'psn:CUSA1': [['2026-11-21', 840]], 'ra:3': [['2026-11-22', 180]] }

test('the median in the figure, the total beside it, a bar per game in its platform colour and the extremes under them', () => {
  const { container } = draw(KNOWN)
  expect(screen.getByText('14 h', { selector: 'span.font-display' })).toBeInTheDocument()
  expect(screen.getByText('the median; 506 h in all')).toBeInTheDocument()
  const bars = [...container.querySelectorAll<HTMLElement>('span[style*="height"]')]
  expect(bars.map((b) => [...b.classList].find((c) => /^bg-/.test(c)))).toEqual(['bg-steam', 'bg-psn', 'bg-chart-2'])
  expect(screen.getByText('Fallout 4: 489 h')).toBeInTheDocument()
  expect(screen.getByText('Zelda: 3 h')).toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'Hours of each game at 100 %: Fallout 4: 489 h, Jak 3: 14 h, Zelda: 3 h' })).toBeInTheDocument()
})

test('it says how many of the games have known hours and why the rest do not, never a made-up one', () => {
  draw({ 'steam:1': [['2026-11-21', 600]] })
  expect(screen.getByText('Hours known for 1 of 4 games. Platforms only give today’s total, so games finished before we started saving hours are left out.')).toBeInTheDocument()
})

test('a game of a few minutes is one hour, never zero', () => {
  draw({ 'steam:1': [['2026-11-21', 10]] })
  expect(screen.getAllByText('1 h', { selector: 'span.font-display' })).toHaveLength(1)
})

test('with none known the figure says unknown, the card keeps its note and explains that new 100 % will fill it', () => {
  draw({})
  expect(screen.getByText('Unknown', { selector: 'span.font-display' })).toBeInTheDocument()
  expect(screen.getByText(/from now on will show up here with its hours/)).toBeInTheDocument()
  expect(screen.getByText(/Hours known for 0 of 4 games/)).toBeInTheDocument()
})

test('a game finished before its hours were kept is not drawn, even when the platform has a total today', () => {
  draw({ 'steam:1': [['2026-12-05', 29340]] })
  expect(screen.getByText('Unknown', { selector: 'span.font-display' })).toBeInTheDocument()
  expect(screen.queryByText(/Fallout 4/)).not.toBeInTheDocument()
})

test('while it is read it keeps its room', () => {
  draw(null, { loading: true })
  expect(screen.queryByText('Unknown')).not.toBeInTheDocument()
})

test('every bar tells its game whole, its platform, the hours until the 100 % and the day it got there, on hover and on focus', () => {
  const long = game('steam', 9, 'The Legend of a Game with a Title Too Long to Fit under a Bar')
  draw({ 'steam:9': [['2026-11-21', 600]], 'psn:CUSA1': [['2026-11-21', 90]] }, {}, [long, GAMES[1]])
  fireEvent.focus(screen.getByRole('img', { name: `${long.title}: 10 h` }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent(long.title)
  expect(tip).toHaveTextContent('10 h to reach 100 %')
  expect(tip).toHaveTextContent('Nov 30')
  expect(tip).toHaveTextContent('Steam')
  fireEvent.blur(screen.getByRole('img', { name: `${long.title}: 10 h` }))
  fireEvent.pointerEnter(screen.getByRole('img', { name: 'Jak 3: 2 h' }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('PlayStation')
})
