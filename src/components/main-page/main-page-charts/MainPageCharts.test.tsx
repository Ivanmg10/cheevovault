jest.mock('@/hooks/useRecentAchievements', () => ({ useRecentAchievements: jest.fn() }))
jest.mock('@/hooks/useActivityHeatmapYear', () => ({ useActivityHeatmapYear: jest.fn() }))
jest.mock('@/context/GamesDataContext', () => ({ useGamesData: () => ({ all: [], hardcore: [], softcore: [], isLoading: false }) }))
jest.mock('@/hooks/useUserRank', () => ({ useUserRank: () => ({ rank: null, isLoading: false }) }))
jest.mock('@/hooks/useUserAwards', () => ({ useUserAwards: () => ({ awards: null, isLoading: false }) }))
jest.mock('@/hooks/useSteamRecentAchievements', () => ({ useSteamRecentAchievements: jest.fn() }))
jest.mock('@/hooks/useXboxRecentAchievements', () => ({ useXboxRecentAchievements: jest.fn() }))
jest.mock('@/context/MainPlatformContext', () => ({ useMainPlatform: jest.fn() }))
jest.mock('@/hooks/useHomeLayout', () => ({ useHomeLayout: jest.fn() }))
jest.mock('@/context/SteamGamesDataContext', () => ({ useSteamGamesData: jest.fn() }))

// The cards themselves have their own tests; here only what each one is fed matters.
function mockProbe(name: string) {
  return {
    __esModule: true,
    default: ({ achievements, isLoading }: { achievements?: { Title: string }[]; isLoading?: boolean }) => (
      <div data-testid={name}>{isLoading ? 'loading' : (achievements ?? []).map((a) => a.Title).join(',')}</div>
    ),
  }
}
jest.mock('./MainPageHeatmap', () => mockProbe('heatmap'))
jest.mock('./MainPageTopGames', () => ({
  __esModule: true,
  default: ({ achievements, isLoading }: { achievements: { Title: string }[]; isLoading?: boolean }) => (
    <div data-testid="top-games">{isLoading ? 'loading' : achievements.map((a) => a.Title).join(',')}</div>
  ),
}))
jest.mock('@/components/achivements-line-chart/AchievementsLineChart', () => mockProbe('daily'))
jest.mock('../main-page-period-stats/MainPagePeriodStats', () => ({
  __esModule: true,
  default: ({ achievements, monthSource, streak, isLoading }: { achievements: { Title: string }[]; monthSource: { Title: string }[]; streak: number | null; isLoading?: boolean }) => (
    <div data-testid="points" data-streak={String(streak)}>{isLoading ? 'loading' : `${achievements.map((a) => a.Title).join(',')}|${monthSource.map((a) => a.Title).join(',')}`}</div>
  ),
}))
jest.mock('./MainPageRarest', () => mockProbe('rarest'))
jest.mock('../main-page-collection/MainPageCollection', () => mockProbe('collection'))
jest.mock('./MainPageBestPeriod', () => ({
  __esModule: true,
  default: ({ xboxYear }: { xboxYear: { Title: string }[] }) => <div data-testid="best">{xboxYear.map((a) => a.Title).join(',')}</div>,
}))
jest.mock('./main-page-games-scatter/MainPageGamesScatter', () => ({
  __esModule: true,
  default: ({ achievements }: { achievements: { Title: string }[] }) => <div data-testid="scatter">{achievements.map((a) => a.Title).join(',')}</div>,
}))
jest.mock('./main-page-month-compare/MainPageMonthCompare', () => mockProbe('month'))
jest.mock('./main-page-habits/MainPageHabits', () => mockProbe('habits'))
jest.mock('../main-page-browse/main-page-console-nav/MainPageConsoleNav', () => mockProbe('nav'))
jest.mock('../main-page-groups-section/MainPageGroupsSection', () => mockProbe('groups'))
jest.mock('../main-page-pinned-section/MainPagePinnedSection', () => ({
  __esModule: true,
  default: ({ gamesReady }: { gamesReady: boolean }) => <div data-testid="favorites">{gamesReady && <div data-testid="games" />}</div>,
}))
jest.mock('../main-page-friends/MainPageFriends', () => ({
  __esModule: true,
  default: ({ active }: { active: boolean }) => <div data-testid="friends" data-active={String(active)} />,
}))
jest.mock('../main-page-browse/main-page-steam-nav/MainPageSteamNav', () => mockProbe('steam-nav'))

import { useRememberedSection } from '@/hooks/useRememberedSection'
import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import MainPageCharts from './MainPageCharts'
import { useRecentAchievements } from '@/hooks/useRecentAchievements'
import { useActivityHeatmapYear } from '@/hooks/useActivityHeatmapYear'
import { useSteamRecentAchievements } from '@/hooks/useSteamRecentAchievements'
import { useXboxRecentAchievements } from '@/hooks/useXboxRecentAchievements'
import { xboxRecentFixture } from '@/test-utils/xboxFixtures'
import { useMainPlatform } from '@/context/MainPlatformContext'
import { useHomeLayout } from '@/hooks/useHomeLayout'
import { useSteamGamesData } from '@/context/SteamGamesDataContext'
import { SubjectContext } from '@/context/SubjectContext'

const RECENT_DAY = `${new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 10)} 10:00:00`
const STEAM_UNLOCK = { appId: 620, gameTitle: 'Portal 2', apiname: 'WIN', title: 'Win', badgeUrl: '', unlockedAt: '2024-01-15T10:00:00.000Z' }

function platform(p: 'ra' | 'steam') {
  ;(useMainPlatform as jest.Mock).mockReturnValue({ platform: p, linked: ['ra', 'steam'], setPlatform: jest.fn() })
}

beforeEach(() => {
  const initial = renderHook(() => useRememberedSection('own', 'overview', ['overview']))
  act(() => initial.result.current[1]('overview'))
  initial.unmount()
  ;(useHomeLayout as jest.Mock).mockReturnValue(['classic', jest.fn()])
  ;(useRecentAchievements as jest.Mock).mockReturnValue({ achievements: [{ Title: 'Recent RA', Date: '2024-01-20 10:00:00' }], isLoading: false })
  ;(useSteamRecentAchievements as jest.Mock).mockReturnValue({ achievements: [STEAM_UNLOCK], isLoading: false })
  ;(useXboxRecentAchievements as jest.Mock).mockReturnValue({ achievements: [], isLoading: false, error: null, retry: jest.fn() })
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ isLinked: true, library: [], libraryLoading: false })
  // The year context merges both platforms itself, so the page passes it on whole.
  ;(useActivityHeatmapYear as jest.Mock).mockReturnValue({
    // RA's last 60 days are taken from the year (#101): one old unlock, one inside the window.
    achievements: [{ Title: 'Year RA', Date: '2023-06-01 10:00:00' }, { Title: 'Heatmap RA', Date: RECENT_DAY }],
    xboxAchievements: [],
    xboxLoading: false,
    psnTrophies: [],
    psnLoading: false,
    isLoading: false,
    error: false,
    refetch: jest.fn(),
  })
})

test('feeds the shared activity cards both platforms, newest first', () => {
  platform('ra')
  const { container } = render(<MainPageCharts />)
  expect(container.querySelector('[data-stats-section]')).toHaveClass('px-4', 'pb-4', 'pt-8', 'fit:pt-5')
  expect(useSteamRecentAchievements).toHaveBeenCalledWith('activity')
  // Steam unlock is dated 2024-01-15, between the two RA fixtures.
  expect(screen.getByTestId('daily')).toHaveTextContent('Recent RA,Win')
  fireEvent.click(screen.getByRole('tab', { name: 'Activity' }))
  expect(screen.getByTestId('scatter')).toHaveTextContent('Recent RA,Win')
})

test.each(['classic', 'cover'])('%s derives Xbox activity from the shared year without a second request', (layout) => {
  platform('ra')
  ;(useHomeLayout as jest.Mock).mockReturnValue([layout, jest.fn()])
  const recent = xboxRecentFixture({ name: 'Recent Xbox', earnedAt: new Date(Date.now() - 10 * 86_400_000).toISOString() })
  const old = xboxRecentFixture({ name: 'Old Xbox', earnedAt: new Date(Date.now() - 100 * 86_400_000).toISOString() })
  ;(useActivityHeatmapYear as jest.Mock).mockReturnValue({
    achievements: [],
    xboxAchievements: [recent, old],
    xboxLoading: false,
    psnTrophies: [],
    psnLoading: false,
    isLoading: false,
    error: false,
    refetch: jest.fn(),
  })

  render(<MainPageCharts />)

  expect(screen.getByTestId('daily')).toHaveTextContent('Recent Xbox')
  expect(screen.getByTestId('daily')).not.toHaveTextContent('Old Xbox')
  expect(useXboxRecentAchievements).not.toHaveBeenCalled()
})

test('the month and habits read the year every platform already loads', () => {
  platform('ra')
  render(<MainPageCharts />)
  fireEvent.click(screen.getByRole('tab', { name: 'Activity' }))
  for (const id of ['month', 'habits']) expect(screen.getByTestId(id)).toHaveTextContent('Year RA')
})

test('loads nothing from Steam without a linked account', () => {
  platform('ra')
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ isLinked: false, library: [], libraryLoading: false })
  render(<MainPageCharts />)
  expect(useSteamRecentAchievements).toHaveBeenCalledWith(null)
})

test.each(['classic', 'cover'])('%s: the activity figures count every platform, whichever profile tab is open', (layout) => {
  platform('steam')
  ;(useHomeLayout as jest.Mock).mockReturnValue([layout, jest.fn()])
  render(<MainPageCharts />)
  expect(screen.getByTestId('points')).toHaveTextContent('Recent RA,Win|Year RA,Heatmap RA')
})

test('the cover leaves the streak out of the figures: it has its own card', () => {
  platform('ra')
  ;(useHomeLayout as jest.Mock).mockReturnValue(['cover', jest.fn()])
  render(<MainPageCharts />)
  expect(screen.getByTestId('points')).toHaveAttribute('data-streak', 'null')
})

/** Every card id the section rail can reach, visiting each section in turn. */
function cardsAcrossSections() {
  const seen = new Set<string>()
  for (const tab of screen.getAllByRole('tab')) {
    fireEvent.click(tab)
    document.querySelectorAll('[data-testid]').forEach((el) => seen.add(el.getAttribute('data-testid')!))
  }
  return seen
}

const RA_ONLY = ['nav']
const STEAM_ONLY = ['steam-nav']
const SHARED = ['points', 'heatmap', 'daily', 'scatter', 'rarest', 'collection', 'groups', 'favorites', 'best', 'month', 'habits']

test('the shared cards are there whichever platform is selected', () => {
  platform('steam')
  render(<MainPageCharts />)
  const cards = cardsAcrossSections()
  for (const id of SHARED) expect(cards).toContain(id)
})

test('in RA mode, shows the RA versions of the platform-specific cards', () => {
  platform('ra')
  render(<MainPageCharts />)
  const cards = cardsAcrossSections()
  for (const id of RA_ONLY) expect(cards).toContain(id)
  for (const id of STEAM_ONLY) expect(cards).not.toContain(id)
})

test('in Steam mode, swaps them for the Steam versions', () => {
  platform('steam')
  render(<MainPageCharts />)
  const cards = cardsAcrossSections()
  for (const id of STEAM_ONLY) expect(cards).toContain(id)
  for (const id of RA_ONLY) expect(cards).not.toContain(id)
  expect(cards).toContain('groups')
})

test('the Activity section does not follow the platform at the top of the page: every platform, whichever is picked', () => {
  ;(useMainPlatform as jest.Mock).mockReturnValue({ platform: 'xbox', linked: ['ra', 'xbox'], setPlatform: jest.fn() })
  render(<MainPageCharts />)
  fireEvent.click(screen.getByRole('tab', { name: 'Activity' }))
  expect(screen.getByTestId('scatter')).toHaveTextContent('Recent RA,Win')
  expect(screen.getByTestId('best')).toBeInTheDocument()
  expect(screen.queryByTestId('top-games')).not.toBeInTheDocument()
})

test('Xbox best periods are cut from the year it already loaded, without the consoles unticked', () => {
  platform('ra')
  ;(useActivityHeatmapYear as jest.Mock).mockReturnValue({
    achievements: [],
    xboxAchievements: [xboxRecentFixture({ name: 'Xbox year' })],
    xboxLoading: false,
    psnTrophies: [],
    psnLoading: false,
    isLoading: false,
    error: false,
    refetch: jest.fn(),
  })
  render(<MainPageCharts />)
  fireEvent.click(screen.getByRole('tab', { name: 'Activity' }))
  expect(screen.getByTestId('best')).toHaveTextContent('Xbox year')
})

test("another player's profile has no Vault Points or hours of ours to show: those two cards are left out", () => {
  platform('ra')
  render(
    <SubjectContext.Provider value="someone">
      <MainPageCharts />
    </SubjectContext.Provider>,
  )
  fireEvent.click(screen.getByRole('tab', { name: 'Activity' }))
  expect(screen.queryByTestId('best')).not.toBeInTheDocument()
  expect(screen.queryByTestId('scatter')).not.toBeInTheDocument()
  expect(screen.getByTestId('top-games')).toBeInTheDocument()
  expect(screen.getByTestId('rarest')).toBeInTheDocument()
})

test('the heatmap reads the year both platforms share, not the 60-day list', () => {
  platform('ra')
  render(<MainPageCharts />)

  // Its own call would be a second one for data the streak already loaded.
  expect(screen.getByTestId('heatmap')).toHaveTextContent('Year RA,Heatmap RA')
})

describe('sections', () => {
  test('opens on the overview: stats, heatmap and daily chart', () => {
    platform('ra')
    render(<MainPageCharts />)
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
    const open = within(screen.getByRole('tabpanel'))
    expect(open.getByTestId('points')).toBeInTheDocument()
    expect(open.getByTestId('heatmap')).toBeInTheDocument()
    expect(open.queryByTestId('rarest')).not.toBeInTheDocument()
  })

  test('the closed sections stay mounted, but hidden and out of reach', () => {
    platform('ra')
    render(<MainPageCharts />)
    const panels = document.querySelectorAll('[role="tabpanel"]')
    expect(panels).toHaveLength(7)
    for (const p of panels) if (p.getAttribute('aria-hidden') === 'true') expect(p).toHaveClass('hidden')
    const closed = [...panels].filter((p) => p.getAttribute('aria-hidden') === 'true')
    expect(closed).toHaveLength(6)
    for (const p of closed) expect(p).toHaveAttribute('inert')
  })

  test('each panel is labelled by its tab', () => {
    platform('ra')
    render(<MainPageCharts />)
    fireEvent.click(screen.getByRole('tab', { name: 'Collection' }))
    const panel = screen.getByRole('tabpanel')
    expect(panel).toHaveAccessibleName('Collection')
    expect(screen.getByTestId('collection')).toBeInTheDocument()
  })

  test('Following is a section of its own, told when it is open so it loads only then', () => {
    platform('ra')
    render(<MainPageCharts />)
    expect(screen.getByTestId('friends')).toHaveAttribute('data-active', 'false')
    fireEvent.click(screen.getByRole('tab', { name: 'Following' }))
    expect(screen.getByTestId('friends')).toHaveAttribute('data-active', 'true')
  })

  test('opening a section brings it into view, smoothly, top first', () => {
    platform('ra')
    const scroll = jest.fn()
    Element.prototype.scrollIntoView = scroll
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 0 })
    render(<MainPageCharts />)
    expect(scroll).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('tab', { name: 'Collection' }))
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    expect(scroll.mock.contexts[0]).toBe(document.querySelector('[data-stats-section]'))
    ;(window.requestAnimationFrame as jest.Mock).mockRestore()
  })
})

test('the pinned achievements have a section of their own', () => {
  platform('ra')
  render(<MainPageCharts />)
  fireEvent.click(screen.getByRole('tab', { name: 'Pinned' }))
  expect(within(screen.getByRole('tabpanel')).getByTestId('favorites')).toBeInTheDocument()
})

test('the sections that load their own data wait for an idle moment, unless opened first (#101)', () => {
  jest.useFakeTimers()
  try {
    platform('ra')
    render(<MainPageCharts />)
    expect(screen.queryByTestId('groups')).not.toBeInTheDocument()
    expect(screen.queryByTestId('favorites')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Pinned' }))
    expect(screen.getByTestId('favorites')).toBeInTheDocument()
    act(() => jest.advanceTimersByTime(2000))
    expect(screen.getByTestId('groups')).toBeInTheDocument()
  } finally {
    jest.useRealTimers()
  }
})

test('the PlayStation 60 days come from the year, without a second request (#101)', () => {
  platform('ra')
  const trophy = (name: string, daysAgo: number) =>
    ({ trophyId: daysAgo, gameId: 7, gameTitle: 'Astro Bot', name, earnedAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString() }) as never
  ;(useActivityHeatmapYear as jest.Mock).mockReturnValue({
    achievements: [],
    xboxAchievements: [],
    xboxLoading: false,
    psnTrophies: [trophy('Recent PSN', 10), trophy('Old PSN', 100)],
    psnLoading: false,
    isLoading: false,
    error: false,
    refetch: jest.fn(),
  })
  render(<MainPageCharts />)
  expect(screen.getByTestId('daily')).toHaveTextContent('Recent PSN')
  expect(screen.getByTestId('daily')).not.toHaveTextContent('Old PSN')
})

test('idle preload waits for a visit before mounting pinned games', () => {
  jest.useFakeTimers()
  try {
    platform('ra')
    render(<MainPageCharts />)
    act(() => jest.advanceTimersByTime(2000))
    expect(screen.getByTestId('favorites')).toBeInTheDocument()
    expect(screen.queryByTestId('games')).toBeNull()
    expect(screen.getByTestId('daily').closest('[aria-hidden="true"]')).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: 'Pinned' }))
    expect(screen.getByTestId('games')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Overview' }))
    expect(screen.getByTestId('games')).toBeInTheDocument()
  } finally {
    jest.useRealTimers()
  }
})

test('returning to Pinned mounts its games immediately without scrolling', () => {
  platform('ra')
  const first = render(<MainPageCharts />)
  fireEvent.click(screen.getByRole('tab', { name: 'Pinned' }))
  first.unmount()
  const scroll = jest.fn()
  Element.prototype.scrollIntoView = scroll
  render(<MainPageCharts />)
  expect(screen.getByRole('tab', { name: 'Pinned', selected: true })).toBeInTheDocument()
  expect(within(screen.getByRole('tabpanel')).getByTestId('games')).toBeInTheDocument()
  expect(scroll).not.toHaveBeenCalled()
})
