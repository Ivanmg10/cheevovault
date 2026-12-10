import { renderHook, waitFor } from '@testing-library/react'
import { fetchWithRetry } from '@/lib/fetchWithRetry'
import { forgetAnswers } from '@/lib/lastAnswers'
import { useAuthSession } from '@/hooks/useAuthSession'
import { useRecentHours } from './useRecentHours'

jest.mock('@/hooks/useAuthSession', () => ({ useAuthSession: jest.fn() }))
jest.mock('@/lib/fetchWithRetry', () => ({
  ...jest.requireActual('@/lib/fetchWithRetry'),
  fetchWithRetry: jest.fn(),
}))

const read = fetchWithRetry as jest.Mock

beforeEach(() => {
  jest.clearAllMocks()
  forgetAnswers()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(useAuthSession as jest.Mock).mockReturnValue({ status: 'authenticated', data: { user: { id: '7' } } })
})

test('reads the hours of the last 30 days', async () => {
  const hours = { ra: [{ gameKey: '1', minutes: 90 }], steam: [], psn: [] }
  read.mockResolvedValue({ hours })
  const { result } = renderHook(() => useRecentHours(true))
  expect(result.current.isLoading).toBe(true)
  await waitFor(() => expect(result.current.hours).toEqual(hours))
  expect(read).toHaveBeenCalledWith('/api/me/recent-hours')
})

test('disabled asks for nothing and is never loading', () => {
  const { result } = renderHook(() => useRecentHours(false))
  expect(read).not.toHaveBeenCalled()
  expect(result.current).toMatchObject({ hours: null, isLoading: false })
})

test('an answer missing a platform is no answer', async () => {
  read.mockResolvedValue({ hours: { ra: [], steam: [] } })
  const { result } = renderHook(() => useRecentHours(true))
  await waitFor(() => expect(read).toHaveBeenCalled())
  await new Promise((r) => setTimeout(r, 20))
  expect(result.current.hours).toBeNull()
})
