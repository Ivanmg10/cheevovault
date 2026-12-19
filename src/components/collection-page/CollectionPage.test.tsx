import { fireEvent, render, screen, within } from '@testing-library/react'
import CollectionPage from './CollectionPage'
import { useCollectionData } from '@/hooks/useCollectionData'
import { useCollectionFirsts } from '@/hooks/useCollectionFirsts'
import { useCollectionFacts } from '@/hooks/useCollectionFacts'
import { useCollectionHours } from '@/hooks/useCollectionHours'
import { datedGames } from '@/utils/collectionStats'
import { applyPerfectOrder, countPerfectGames, type PerfectGame } from '@/utils/perfectGames'
import { en } from '@/translations/en'

jest.mock('@/hooks/useCollectionData', () => ({ useCollectionData: jest.fn() }))
jest.mock('@/hooks/useCollectionFirsts', () => ({ useCollectionFirsts: jest.fn() }))
jest.mock('@/hooks/useCollectionFacts', () => ({ useCollectionFacts: jest.fn() }))
jest.mock('@/hooks/useCollectionHours', () => ({ useCollectionHours: jest.fn() }))
jest.mock('@/components/game-cover/GameCover', () => ({ __esModule: true, default: ({ id }: { id: number }) => <span data-testid={`cover-${id}`} /> }))
jest.mock('@/components/game-icon/GameIcon', () => ({ __esModule: true, default: ({ id }: { id: number }) => <span data-testid={`icon-${id}`} /> }))
jest.mock('@/components/main-page/main-page-collection/collection-numbers/CollectionNumbers', () => ({
  __esModule: true,
  default: ({ onSelect }: { onSelect: (source: 'ra' | 'steam') => void }) => (
    <div data-testid="numbers">
      <button onClick={() => onSelect('ra')}>RetroAchievements</button>
      <button onClick={() => onSelect('steam')}>Steam</button>
    </div>
  ),
}))
// The lazy plot and the order modal: drawn on their own, tested on their own.
jest.mock('next/dynamic', () => ({ __esModule: true, default: () => () => <div data-testid="lazy" /> }))

jest.useFakeTimers({ now: new Date('2026-11-20T12:00:00Z'), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'queueMicrotask', 'nextTick'] })

const game = (id: number, title: string): PerfectGame => ({ key: `ra:${id}`, source: 'ra', id, title, subtitle: 'SNES', hardcore: true })
const GAMES = [game(1, 'Zelda'), game(2, 'Metroid'), game(3, 'Kirby')]
const DATES = new Map([['ra:1', '2026-03-09 10:00:00'], ['ra:2', '2026-03-14 10:00:00'], ['ra:3', '2025-06-01 10:00:00']])

const data = (over: Record<string, unknown> = {}) => ({
  games: GAMES,
  allGames: GAMES,
  ordered: applyPerfectOrder(GAMES, []),
  counts: countPerfectGames(GAMES),
  dates: DATES,
  dated: datedGames(GAMES, DATES, 'UTC'),
  latest: [{ key: 'ra:2', source: 'ra', id: 2, title: 'Metroid', subtitle: 'SNES', date: '2026-03-14 10:00:00', hardcore: true }],
  order: [],
  saveOrder: jest.fn(),
  orderError: false,
  retryOrder: jest.fn(),
  awards: null,
  steamGames: [],
  psnGames: [],
  xboxGames: [],
  isLoading: false,
  error: false,
  failedSources: [],
  retry: jest.fn(),
  ...over,
})
const firsts = (over: Record<string, unknown> = {}) => ({ firsts: { 'ra:1': '2026-03-07', 'ra:2': '2026-03-09' }, isLoading: false, error: false, refetch: jest.fn(), ...over })

const facts = (over: Record<string, unknown> = {}) => ({ facts: { hardest: { 'psn:9': { rarity: 2, platinum: true, hardness: 1.5 } }, years: { 'ra:1': 1998 } }, isLoading: false, error: false, refetch: jest.fn(), ...over })
// Zelda was finished on 2026-03-09, after its hours were first kept.
const kept = (over: Record<string, unknown> = {}) => ({ rows: { 'ra:1': [['2026-03-01', 600]] }, isLoading: false, error: false, refetch: jest.fn(), ...over })

beforeEach(() => {
  ;(useCollectionFacts as jest.Mock).mockReturnValue(facts())
  ;(useCollectionHours as jest.Mock).mockReturnValue(kept())
  ;(useCollectionData as jest.Mock).mockReturnValue(data())
  ;(useCollectionFirsts as jest.Mock).mockReturnValue(firsts())
})

test('a platform press filters the hero and all games, a second press restores both', () => {
  const portal = { ...game(4, 'Portal'), key: 'steam:4', source: 'steam' as const, hardcore: false, date: '2026-03-15 10:00:00' }
  const allGames = [...GAMES, portal]
  jest.mocked(useCollectionData).mockImplementation((platform) => {
    const games = platform ? allGames.filter((g) => g.source === platform) : allGames
    return data({ allGames, games, ordered: games, counts: countPerfectGames(games), latest: platform ? data().latest : [portal] }) as ReturnType<typeof useCollectionData>
  })
  render(<CollectionPage />)
  const hero = within(screen.getByRole('region', { name: en.collectionPage.title }))
  const all = within(screen.getByRole('group', { name: en.cards.sectionCollection }).parentElement!)
  const toggle = screen.getByRole('button', { name: 'RetroAchievements' })
  expect(hero.getByText('Portal')).toBeInTheDocument()
  expect(all.getByText('Portal')).toBeInTheDocument()
  fireEvent.click(toggle)
  expect(hero.getByText('Metroid')).toBeInTheDocument()
  expect(all.queryByText('Portal')).not.toBeInTheDocument()
  expect(all.getByText('Zelda')).toBeInTheDocument()
  fireEvent.click(toggle)
  expect(hero.getByText('Portal')).toBeInTheDocument()
  expect(all.getByText('Portal')).toBeInTheDocument()
})

test('every section of the page, top to bottom, from the finished games', () => {
  render(<CollectionPage />)
  expect(screen.getByRole('heading', { level: 1, name: en.collectionPage.title })).toBeInTheDocument()
  expect(screen.getByTestId('numbers')).toBeInTheDocument()
  expect(screen.getByRole('table', { name: en.collectionPage.calendar.title })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: en.collectionPage.pace.title })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: en.collectionPage.growth.title })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: en.collectionPage.weekday.title })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: en.collectionPage.gaps.title })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: en.collectionPage.span.title })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: en.collectionPage.all.title })).toBeInTheDocument()
})

test('the seven charts come after the numbers, from the games at 100% and what the app keeps', () => {
  render(<CollectionPage />)
  const charts = screen.getByRole('region', { name: en.collectionPage.charts.title })
  for (const title of Object.values({ a: en.collectionPage.charts.hours.title, b: en.collectionPage.charts.hardest.title, c: en.collectionPage.charts.hour.title, d: en.collectionPage.charts.consoles.title, e: en.collectionPage.charts.years.title, f: en.collectionPage.charts.months.title, g: en.collectionPage.charts.age.title })) {
    expect(within(charts).getByRole('heading', { level: 2, name: title })).toBeInTheDocument()
  }
  expect(within(charts).getByRole('group', { name: /Hours of each game at 100 %: Zelda: 10 h/ })).toBeInTheDocument()
})

test('the two charts that wait on a read of their own keep their boxes meanwhile, and the others do not wait', () => {
  ;(useCollectionFacts as jest.Mock).mockReturnValue(facts({ facts: null, isLoading: true }))
  render(<CollectionPage />)
  const charts = screen.getByRole('region', { name: en.collectionPage.charts.title })
  expect(within(charts).queryByText(en.collectionPage.charts.hardest.empty)).not.toBeInTheDocument()
  expect(within(charts).getByRole('group', { name: /Games at 100 % by console/ })).toBeInTheDocument()
})

test('this year is counted on the player own calendar from the finished games (2 of 3 are in 2026)', () => {
  render(<CollectionPage />)
  expect(screen.getByText('games at 100% in 2026')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'March 2026: 2 games' })).toBeInTheDocument()
})

test('first to last is made from the first days the route gave', () => {
  render(<CollectionPage />)
  const card = screen.getByRole('heading', { level: 2, name: en.collectionPage.span.title }).closest('div')!.parentElement!
  expect(within(card).getByText('The fastest').parentElement).toHaveTextContent('2 days')
  expect(within(card).getByText('The longest').parentElement).toHaveTextContent('5 days')
})

test('a failed read of the first days only affects its own card, which offers to ask again', () => {
  const refetch = jest.fn()
  ;(useCollectionFirsts as jest.Mock).mockReturnValue(firsts({ firsts: null, error: true, refetch }))
  render(<CollectionPage />)
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: en.gameInfoPage.retry }))
  expect(refetch).toHaveBeenCalled()
})

test('it lands whole: while any platform is loading only the skeleton shows', () => {
  ;(useCollectionData as jest.Mock).mockReturnValue(data({ isLoading: true }))
  render(<CollectionPage />)
  expect(screen.getByRole('status', { name: en.collectionPage.title })).toHaveAttribute('aria-busy', 'true')
  expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
})

test('a failed read of a platform offers to ask again', () => {
  const retry = jest.fn()
  ;(useCollectionData as jest.Mock).mockReturnValue(data({ error: true, retry }))
  render(<CollectionPage />)
  expect(screen.getByRole('alert')).toHaveTextContent(en.charts.failedToLoad)
  fireEvent.click(screen.getByRole('button', { name: en.gameInfoPage.retry }))
  expect(retry).toHaveBeenCalled()
})

test('a failed read of the player order is not shown as their order', () => {
  const retryOrder = jest.fn()
  ;(useCollectionData as jest.Mock).mockReturnValue(data({ orderError: true, retryOrder }))
  render(<CollectionPage />)
  fireEvent.click(screen.getByRole('button', { name: en.gameInfoPage.retry }))
  expect(retryOrder).toHaveBeenCalled()
})

test('with nothing at 100% every section keeps its place and says what will come', () => {
  ;(useCollectionData as jest.Mock).mockReturnValue(data({ games: [], ordered: [], dated: [], dates: new Map(), latest: [], counts: countPerfectGames([]) }))
  render(<CollectionPage />)
  expect(screen.getByRole('table')).toBeInTheDocument()
  expect(screen.getByText(en.collectionPage.growth.empty)).toBeInTheDocument()
  expect(screen.getByText(en.collectionPage.span.empty)).toBeInTheDocument()
  expect(screen.getByText(en.collectionPage.gaps.longestNone)).toBeInTheDocument()
})

test('a platform that cannot be read is named over the page, which shows the rest, and its retry asks again', () => {
  const retry = jest.fn()
  ;(useCollectionData as jest.Mock).mockReturnValue(data({ failedSources: ['xbox'], retry }))
  render(<CollectionPage />)
  expect(screen.getByText(/Xbox could not be read/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(retry).toHaveBeenCalled()
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
})
