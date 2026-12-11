import { renderHook, waitFor } from '@testing-library/react'
import { fetchWithRetry } from '@/lib/fetchWithRetry'
import { forgetAnswers } from '@/lib/lastAnswers'
import { useAuthSession } from '@/hooks/useAuthSession'
import { useCollectionFacts } from './useCollectionFacts'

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

test('reads the facts of the signed-in player: the hardest trophies and the release years', async () => {
  signedIn('authenticated')
  const facts = { hardest: { 'psn:1': { rarity: 1.6, platinum: true, hardness: 1.4 } }, years: { 'ra:5': 1998 } }
  read.mockResolvedValue(facts)
  const { result } = renderHook(() => useCollectionFacts())
  expect(result.current.isLoading).toBe(true)
  await waitFor(() => expect(result.current.facts).toEqual(facts))
  expect(result.current.isLoading).toBe(false)
  expect(read).toHaveBeenCalledWith('/api/collection/facts')
})

test('an answer that is not the two maps is no answer, never half of one', async () => {
  signedIn('authenticated')
  read.mockResolvedValue({ hardest: [], years: null })
  const { result } = renderHook(() => useCollectionFacts())
  await waitFor(() => expect(read).toHaveBeenCalled())
  await new Promise((r) => setTimeout(r, 20))
  expect(result.current.facts).toBeNull()
})

test('waits for the session and asks for nothing when signed out', () => {
  signedIn('loading')
  const { result, rerender } = renderHook(() => useCollectionFacts())
  expect(result.current.isLoading).toBe(true)
  signedIn('unauthenticated')
  rerender()
  expect(read).not.toHaveBeenCalled()
  expect(result.current).toMatchObject({ facts: null, isLoading: false })
})
