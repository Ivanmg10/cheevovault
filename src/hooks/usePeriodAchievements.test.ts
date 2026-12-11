import { renderHook, waitFor } from '@testing-library/react'
import { fetchWithRetry } from '@/lib/fetchWithRetry'
import { useAuthSession } from '@/hooks/useAuthSession'
import { usePeriodAchievements } from './usePeriodAchievements'

jest.mock('@/hooks/useAuthSession', () => ({ useAuthSession: jest.fn() }))
jest.mock('@/lib/fetchWithRetry', () => ({
  ...jest.requireActual('@/lib/fetchWithRetry'),
  fetchWithRetry: jest.fn(),
}))

const read = fetchWithRetry as jest.Mock

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(useAuthSession as jest.Mock).mockReturnValue({ status: 'authenticated', data: { user: { id: '7' } } })
})

test('a null request asks for nothing', () => {
  const { result } = renderHook(() => usePeriodAchievements(null))
  expect(read).not.toHaveBeenCalled()
  expect(result.current).toMatchObject({ achievements: null, isLoading: false })
})

test('builds the URL with the period and the app language, and returns the list', async () => {
  read.mockResolvedValue({ achievements: [{ AchievementID: 1 }] })
  const { result } = renderHook(() => usePeriodAchievements({ source: 'steam', kind: 'week', start: '2026-11-23' }))
  await waitFor(() => expect(result.current.achievements).toEqual([{ AchievementID: 1 }]))
  expect(read).toHaveBeenCalledWith('/api/me/period-achievements?source=steam&kind=week&start=2026-11-23&lang=en')
})

test('an answer without a list fails the read', async () => {
  read.mockResolvedValue({ achievements: 'nope' })
  const { result } = renderHook(() => usePeriodAchievements({ source: 'ra', kind: 'day', start: '2026-11-23' }))
  await waitFor(() => expect(read).toHaveBeenCalled())
  await new Promise((r) => setTimeout(r, 20))
  expect(result.current.achievements).toBeNull()
})
