import { renderHook, waitFor } from '@testing-library/react'
import { fetchWithRetry } from '@/lib/fetchWithRetry'
import { forgetAnswers } from '@/lib/lastAnswers'
import { useAuthSession } from '@/hooks/useAuthSession'
import { useBestPeriods } from './useBestPeriods'

jest.mock('@/hooks/useAuthSession', () => ({ useAuthSession: jest.fn() }))
jest.mock('@/lib/fetchWithRetry', () => ({
  ...jest.requireActual('@/lib/fetchWithRetry'),
  fetchWithRetry: jest.fn(),
}))

const read = fetchWithRetry as jest.Mock
const signedIn = (status: 'authenticated' | 'loading' | 'unauthenticated') =>
  (useAuthSession as jest.Mock).mockReturnValue({ status, data: status === 'authenticated' ? { user: { id: '7' } } : null })

beforeEach(() => {
  jest.clearAllMocks()
  forgetAnswers()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('reads the best periods of the signed-in player', async () => {
  signedIn('authenticated')
  const periods = { day: { start: '2026-11-01', points: 90 }, week: null, month: null, recent: { day: [90], week: [], month: [] } }
  read.mockResolvedValue({ periods })
  const { result } = renderHook(() => useBestPeriods())
  expect(result.current.isLoading).toBe(true)
  await waitFor(() => expect(result.current.periods).toEqual(periods))
  expect(result.current.isLoading).toBe(false)
  expect(read).toHaveBeenCalledWith('/api/me/best-periods')
})

test('an answer that is not a map of platforms is no answer', async () => {
  signedIn('authenticated')
  read.mockResolvedValue({ periods: [] })
  const { result } = renderHook(() => useBestPeriods())
  await waitFor(() => expect(read).toHaveBeenCalled())
  await new Promise((r) => setTimeout(r, 20))
  expect(result.current.periods).toBeNull()
})

test('signed out asks for nothing', () => {
  signedIn('unauthenticated')
  const { result } = renderHook(() => useBestPeriods())
  expect(read).not.toHaveBeenCalled()
  expect(result.current.periods).toBeNull()
})
