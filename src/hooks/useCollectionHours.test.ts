import { renderHook, waitFor } from '@testing-library/react'
import { fetchWithRetry } from '@/lib/fetchWithRetry'
import { forgetAnswers } from '@/lib/lastAnswers'
import { useAuthSession } from '@/hooks/useAuthSession'
import { useCollectionHours } from './useCollectionHours'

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

test('reads the hours kept per day of the signed-in player', async () => {
  signedIn('authenticated')
  read.mockResolvedValue({ rows: { 'steam:620': [['2026-11-21', 600]] } })
  const { result } = renderHook(() => useCollectionHours())
  expect(result.current.isLoading).toBe(true)
  await waitFor(() => expect(result.current.rows).toEqual({ 'steam:620': [['2026-11-21', 600]] }))
  expect(result.current.isLoading).toBe(false)
  expect(read).toHaveBeenCalledWith('/api/collection/hours')
})

test('an answer that is not a map of rows is no answer', async () => {
  signedIn('authenticated')
  read.mockResolvedValue({ rows: [] })
  const { result } = renderHook(() => useCollectionHours())
  await waitFor(() => expect(read).toHaveBeenCalled())
  await new Promise((r) => setTimeout(r, 20))
  expect(result.current.rows).toBeNull()
})

test('signed out asks for nothing', () => {
  signedIn('unauthenticated')
  const { result } = renderHook(() => useCollectionHours())
  expect(read).not.toHaveBeenCalled()
  expect(result.current.rows).toBeNull()
})
