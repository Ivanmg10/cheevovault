jest.mock('@/components/day-achievements-modal/DayAchievementsModal', () => ({
  __esModule: true,
  default: ({ date, utc, achievements }: { date: string; utc?: boolean; achievements: unknown[] }) => (
    <div data-testid="day-modal">{`${date}:${utc ? 'utc' : 'local'}:${achievements.length}`}</div>
  ),
}))
jest.mock('@/components/period-achievements-modal/PeriodAchievementsModal', () => ({
  __esModule: true,
  default: ({ title, hint, achievements }: { title: string; hint?: string; achievements: { Date: string }[] }) => (
    <div data-testid={hint ? 'week-modal' : 'month-modal'}>{`${title}:${achievements.length}`}</div>
  ),
}))
jest.mock('@/hooks/useBestPeriods', () => ({ useBestPeriods: jest.fn() }))
jest.mock('@/hooks/usePeriodAchievements', () => ({ usePeriodAchievements: jest.fn() }))
jest.mock('@/hooks/usePsnUnverified', () => ({ usePsnUnverified: jest.fn() }))
jest.mock('@/hooks/useConsoleVisibility', () => ({ useConsoleVisibility: () => ({ isShown: (a: { ConsoleName: string }) => a.ConsoleName !== 'Hidden' }) }))
jest.mock('@/lib/notify', () => ({ notify: { success: jest.fn(), error: jest.fn() } }))

import { render, screen, fireEvent } from '@testing-library/react'
import MainPageBestPeriod from './MainPageBestPeriod'
import { useBestPeriods } from '@/hooks/useBestPeriods'
import { usePeriodAchievements } from '@/hooks/usePeriodAchievements'
import { usePsnUnverified } from '@/hooks/usePsnUnverified'
import { notify } from '@/lib/notify'
import { en } from '@/translations/en'
import type { RecentAchievement } from '@/types/types'
import type { BestPeriods } from '@/lib/bestPeriods'

const recent = { day: [0, 3, 1250], week: [10, 3100], month: [9000] }
const PERIODS: BestPeriods = {
  ra: { day: { start: '2024-01-10', points: 1250 }, week: { start: '2024-01-08', points: 3100 }, month: { start: '2024-01-01', points: 9000 }, recent },
  steam: { day: { start: '2024-02-03', points: 40 }, week: null, month: null, recent },
  xbox: { day: { start: '2020-01-10', points: 5 }, week: { start: '2026-11-23', points: 7 }, month: null, recent },
}

function ach(date: string, over: Partial<RecentAchievement> = {}): RecentAchievement {
  return {
    Date: `${date} 12:00:00`, HardcoreMode: '0', AchievementID: Math.random(), Title: 't', Description: '', BadgeName: '',
    Points: 0, GameID: 1, GameTitle: 'g', ConsoleName: 'SNES', ...over,
  }
}

const periods = (over: Record<string, unknown> = {}) =>
  (useBestPeriods as jest.Mock).mockReturnValue({ periods: PERIODS, isLoading: false, error: false, refetch: jest.fn(), ...over })
const loaded = (over: Record<string, unknown> = {}) =>
  (usePeriodAchievements as jest.Mock).mockReturnValue({ achievements: null, isLoading: false, error: false, refetch: jest.fn(), ...over })

const card = (label: string) => screen.getByText(label).closest('button')!

beforeEach(() => {
  jest.clearAllMocks()
  periods()
  loaded()
  ;(usePsnUnverified as jest.Mock).mockReturnValue(false)
})

test('shows the platform\'s best periods in Vault Points, each with when it was', () => {
  render(<MainPageBestPeriod platform="ra" xboxYear={[]} />)
  expect(card(en.cards.bestDay)).toHaveTextContent('1,250')
  expect(card(en.cards.bestDay)).toHaveAccessibleName(`${en.cards.bestDay}: 1,250 ${en.cards.vaultPointsUnit}, Jan 10, 2024`)
  expect(card(en.cards.bestDay)).toHaveTextContent('Jan 10, 2024')
  expect(card(en.cards.bestWeek)).toHaveTextContent('3,100')
  expect(card(en.cards.bestWeek)).toHaveTextContent('week of Jan 8, 2024')
  expect(card(en.cards.bestMonth)).toHaveTextContent('January 2024')
  expect(screen.getByText(en.cards.bestPerformanceHint)).toBeInTheDocument()
})

test('follows the platform, and a period it has none of says so', () => {
  render(<MainPageBestPeriod platform="steam" xboxYear={[]} />)
  expect(card(en.cards.bestDay)).toHaveTextContent('40')
  expect(screen.getAllByText(en.cards.noData)).toHaveLength(2)
})

test('a PlayStation not verified asks to verify it instead of listing zeros', () => {
  ;(usePsnUnverified as jest.Mock).mockReturnValue(true)
  render(<MainPageBestPeriod platform="psn" xboxYear={[]} />)
  expect(screen.getByText(en.psn.verification.vaultLine)).toBeInTheDocument()
  expect(screen.queryByText(en.cards.bestDay)).not.toBeInTheDocument()
})

test('shows placeholders while loading and a retry when it failed', () => {
  periods({ periods: null, isLoading: true })
  const { rerender } = render(<MainPageBestPeriod platform="ra" xboxYear={[]} />)
  expect(screen.queryByText(en.cards.noData)).not.toBeInTheDocument()
  expect(screen.queryByText(en.cards.bestDay)).not.toBeInTheDocument()
  const refetch = jest.fn()
  periods({ periods: null, error: true, refetch })
  rerender(<MainPageBestPeriod platform="ra" xboxYear={[]} />)
  fireEvent.click(screen.getByRole('button', { name: en.gameInfoPage.retry }))
  expect(refetch).toHaveBeenCalled()
})

test('a click loads the period\'s achievements, busy meanwhile, then opens its dialog (the day by UTC)', async () => {
  const { rerender } = render(<MainPageBestPeriod platform="ra" xboxYear={[]} />)
  loaded({ isLoading: true })
  fireEvent.click(card(en.cards.bestDay))
  expect(usePeriodAchievements).toHaveBeenLastCalledWith({ source: 'ra', kind: 'day', start: '2024-01-10' })
  expect(card(en.cards.bestDay)).toHaveAttribute('aria-busy', 'true')
  expect(screen.queryByTestId('day-modal')).not.toBeInTheDocument()

  loaded({ achievements: [ach('2024-01-10'), ach('2024-01-10', { ConsoleName: 'Hidden' })] })
  rerender(<MainPageBestPeriod platform="ra" xboxYear={[]} />)
  // The game on an unticked console is left out.
  expect(await screen.findByTestId('day-modal')).toHaveTextContent('2024-01-10:utc:1')
})

test('the week and the month open their own dialog', async () => {
  loaded({ achievements: [ach('2024-01-06')] })
  render(<MainPageBestPeriod platform="ra" xboxYear={[]} />)
  fireEvent.click(card(en.cards.bestWeek))
  expect(await screen.findByTestId('week-modal')).toHaveTextContent(`${en.cards.bestWeek}:1`)
  fireEvent.click(card(en.cards.bestMonth))
  expect(await screen.findByTestId('month-modal')).toHaveTextContent(`${en.cards.bestMonth} · January 2024:1`)
})

test('a failed read says so in a toast, and the same period can be asked again', () => {
  const refetch = jest.fn()
  const { rerender } = render(<MainPageBestPeriod platform="ra" xboxYear={[]} />)
  fireEvent.click(card(en.cards.bestDay))
  loaded({ error: true, refetch })
  rerender(<MainPageBestPeriod platform="ra" xboxYear={[]} />)
  expect(notify.error).toHaveBeenCalledWith(en.toast.periodLoadFailed)
  expect(screen.queryByTestId('day-modal')).not.toBeInTheDocument()
  fireEvent.click(card(en.cards.bestDay))
  expect(refetch).toHaveBeenCalled()
})

test('Xbox lists its own year, no call: a period within it opens at once, an older one is not a button', () => {
  const xboxYear = [ach('2026-11-24', { Source: 'xbox' }), ach('2026-11-30', { Source: 'xbox' })]
  jest.useFakeTimers({ now: new Date('2026-11-29T12:00:00Z') })
  try {
    render(<MainPageBestPeriod platform="xbox" xboxYear={xboxYear} />)
    // The 2020 day is older than the loaded year.
    expect(screen.queryByRole('button', { name: new RegExp(en.cards.bestDay) })).not.toBeInTheDocument()
    expect(screen.getByText(en.cards.bestDay)).toBeInTheDocument()
    fireEvent.click(card(en.cards.bestWeek))
    expect(screen.getByTestId('week-modal')).toHaveTextContent(`${en.cards.bestWeek}:1`)
    expect(usePeriodAchievements).toHaveBeenLastCalledWith(null)
  } finally {
    jest.useRealTimers()
  }
})
