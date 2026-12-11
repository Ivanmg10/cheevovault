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
jest.mock('@/context/MainPlatformContext', () => ({ useMainPlatform: jest.fn() }))
jest.mock('@/lib/notify', () => ({ notify: { success: jest.fn(), error: jest.fn() } }))

import { render, screen, fireEvent } from '@testing-library/react'
import MainPageBestPeriod from './MainPageBestPeriod'
import { useBestPeriods } from '@/hooks/useBestPeriods'
import { usePeriodAchievements } from '@/hooks/usePeriodAchievements'
import { usePsnUnverified } from '@/hooks/usePsnUnverified'
import { useMainPlatform } from '@/context/MainPlatformContext'
import { notify } from '@/lib/notify'
import { en } from '@/translations/en'
import type { RecentAchievement } from '@/types/types'
import type { BestPeriods } from '@/lib/bestPeriods'

const NOW = new Date('2026-12-10T12:00:00Z')
const PERIODS: BestPeriods = {
  day: { start: '2026-12-02', points: 1250 },
  week: { start: '2024-01-08', points: 3100 },
  month: null,
  recent: { day: [...Array(29).fill(0), 40], week: Array(16).fill(0), month: Array(12).fill(0) },
}
PERIODS.recent.day[21] = 1250 // 2 December, the record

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
const linked = (list: string[]) => (useMainPlatform as jest.Mock).mockReturnValue({ linked: list })

const record = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}:`) })
const asked = () => (usePeriodAchievements as jest.Mock).mock.calls.slice(-3).map(([req]) => req)

beforeEach(() => {
  jest.clearAllMocks()
  jest.useFakeTimers({ now: NOW })
  periods()
  loaded()
  linked(['ra', 'steam'])
  ;(usePsnUnverified as jest.Mock).mockReturnValue(false)
})
afterEach(() => jest.useRealTimers())

test('the records of every platform added up, each with when it was; a kind with none says so', () => {
  render(<MainPageBestPeriod xboxYear={[]} />)
  expect(record(en.cards.bestDay)).toHaveAccessibleName(`${en.cards.bestDay}: 1,250 ${en.cards.vaultPointsUnit}, Dec 2`)
  expect(screen.getByText('1,250')).toBeInTheDocument()
  expect(record(en.cards.bestWeek)).toHaveAccessibleName(`${en.cards.bestWeek}: 3,100 ${en.cards.vaultPointsUnit}, week of Jan 8, 2024`)
  expect(screen.getByText(en.cards.noData)).toBeInTheDocument()
})

test('a bar looked at says its period and points, and marks the record and the one in progress', () => {
  render(<MainPageBestPeriod xboxYear={[]} />)
  const days = screen.getByRole('group', { name: en.cards.bestDay })
  const best = screen.getByRole('button', { name: `Dec 2: 1,250 ${en.cards.vaultPointsUnit}` })
  fireEvent.focus(best)
  expect(screen.getByRole('tooltip')).toHaveTextContent(en.cards.recordTag)
  expect(screen.getByRole('tooltip')).toHaveTextContent(en.cards.periodOpen)
  fireEvent.blur(best)
  fireEvent.focus(screen.getByRole('button', { name: `Dec 10: 40 ${en.cards.vaultPointsUnit}` }))
  expect(screen.getByRole('tooltip')).toHaveTextContent(en.cards.periodNow)
  // A day with nothing is only a picture.
  expect(days.querySelectorAll('[role="img"]').length).toBe(28)
})

test('a click on a bar opens that period, from every linked platform', () => {
  render(<MainPageBestPeriod xboxYear={[]} />)
  fireEvent.click(screen.getByRole('button', { name: `Dec 10: 40 ${en.cards.vaultPointsUnit}` }))
  expect(asked()).toEqual([{ source: 'ra', kind: 'day', start: '2026-12-10' }, { source: 'steam', kind: 'day', start: '2026-12-10' }, null])
})

test('a record loads from every platform, busy meanwhile, then opens its dialog with them all', async () => {
  const { rerender } = render(<MainPageBestPeriod xboxYear={[]} />)
  loaded({ isLoading: true })
  fireEvent.click(record(en.cards.bestDay))
  expect(record(en.cards.bestDay)).toHaveAttribute('aria-busy', 'true')
  expect(screen.queryByTestId('day-modal')).not.toBeInTheDocument()

  loaded({ achievements: [ach('2026-12-02'), ach('2026-12-02', { ConsoleName: 'Hidden' })] })
  rerender(<MainPageBestPeriod xboxYear={[]} />)
  // RA and Steam both answered (the mock gives each the same list); the unticked console is left out.
  expect(await screen.findByTestId('day-modal')).toHaveTextContent('2026-12-02:utc:2')
})

test('the week opens its own dialog', async () => {
  loaded({ achievements: [ach('2024-01-09')] })
  render(<MainPageBestPeriod xboxYear={[]} />)
  fireEvent.click(record(en.cards.bestWeek))
  expect(await screen.findByTestId('week-modal')).toHaveTextContent(`${en.cards.bestWeek}:2`)
})

test('Xbox joins from the year the browser holds, with no call of its own', async () => {
  linked(['xbox'])
  render(<MainPageBestPeriod xboxYear={[ach('2026-12-02', { Source: 'xbox' }), ach('2026-11-30', { Source: 'xbox' })]} />)
  fireEvent.click(record(en.cards.bestDay))
  expect(asked()).toEqual([null, null, null])
  expect(await screen.findByTestId('day-modal')).toHaveTextContent('2026-12-02:utc:1')
})

test('a failed read says so in a toast, and the same period can be asked again', () => {
  const refetch = jest.fn()
  const { rerender } = render(<MainPageBestPeriod xboxYear={[]} />)
  fireEvent.click(record(en.cards.bestDay))
  loaded({ error: true, refetch })
  rerender(<MainPageBestPeriod xboxYear={[]} />)
  expect(notify.error).toHaveBeenCalledWith(en.toast.periodLoadFailed)
  fireEvent.click(record(en.cards.bestDay))
  expect(refetch).toHaveBeenCalled()
})

test('a PlayStation not verified adds nothing, and a line says so under the records', () => {
  ;(usePsnUnverified as jest.Mock).mockReturnValue(true)
  render(<MainPageBestPeriod xboxYear={[]} />)
  expect(screen.getByText(en.psn.verification.vaultLine)).toBeInTheDocument()
  expect(record(en.cards.bestDay)).toBeInTheDocument()
})

test('shows placeholders while loading and a retry when it failed', () => {
  periods({ periods: null, isLoading: true })
  const { rerender } = render(<MainPageBestPeriod xboxYear={[]} />)
  expect(screen.queryByText(en.cards.bestDay)).not.toBeInTheDocument()
  const refetch = jest.fn()
  periods({ periods: null, error: true, refetch })
  rerender(<MainPageBestPeriod xboxYear={[]} />)
  fireEvent.click(screen.getByRole('button', { name: en.gameInfoPage.retry }))
  expect(refetch).toHaveBeenCalled()
})
