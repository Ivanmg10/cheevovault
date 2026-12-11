import { renderHook, waitFor } from '@testing-library/react'
import { fetchWithRetry } from '@/lib/fetchWithRetry'
import { forgetAnswers } from '@/lib/lastAnswers'
import { useAuthSession } from '@/hooks/useAuthSession'
import { useCollectionFirsts } from './useCollectionFirsts'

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

test('reads the first days of the signed-in player and gives them by game key', async () => {
  signedIn('authenticated')
  read.mockResolvedValue({ firsts: { 'steam:620': '2024-05-02' } })
  const { result } = renderHook(() => useCollectionFirsts())
  expect(result.current.isLoading).toBe(true)
  await waitFor(() => expect(result.current.firsts).toEqual({ 'steam:620': '2024-05-02' }))
  expect(result.current.isLoading).toBe(false)
  expect(read).toHaveBeenCalledWith('/api/collection/firsts')
})

test('waits for the session and asks for nothing when signed out', () => {
  signedIn('loading')
  const { result, rerender } = renderHook(() => useCollectionFirsts())
  expect(result.current.isLoading).toBe(true)
  signedIn('unauthenticated')
  rerender()
  expect(read).not.toHaveBeenCalled()
  expect(result.current).toMatchObject({ firsts: null, isLoading: false })
})
