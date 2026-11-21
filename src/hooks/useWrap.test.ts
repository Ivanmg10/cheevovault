import { renderHook, waitFor } from '@testing-library/react'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { useWrap } from './useWrap'

const mockSession = jest.fn()
jest.mock('@/hooks/useAuthSession', () => ({ useAuthSession: () => mockSession() }))
const mockFetch = jest.fn()
jest.mock('@/lib/fetchWithRetry', () => ({ fetchWithRetry: (...a: unknown[]) => mockFetch(...a), scheduleRetry: () => false }))

// A player of each test's own: the last answers are kept per player for the whole run.
let player = 0
const signedIn = () => ({ data: { user: { id: String(++player) } }, status: 'authenticated' })

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  mockSession.mockReturnValue(signedIn())
})

test('reads the player\'s own year and hands the snapshot over', async () => {
  const snapshot = wrapSnapshot()
  mockFetch.mockResolvedValue({ data: snapshot, storySeenAt: null })
  const { result } = renderHook(() => useWrap(2026))
  expect(result.current.isLoading).toBe(true)
  await waitFor(() => expect(result.current.wrap?.data.year).toBe(2026))
  expect(mockFetch).toHaveBeenCalledWith('/api/wrap/2026')
  expect(result.current).toMatchObject({ isLoading: false, notReady: false, error: false })
  expect(result.current.wrap?.storySeenAt).toBeNull()
})

test('a 404 is "not ready", not an error to retry', async () => {
  mockFetch.mockRejectedValue(Object.assign(new Error('HTTP 404'), { status: 404 }))
  const { result } = renderHook(() => useWrap(2026))
  await waitFor(() => expect(result.current.isLoading).toBe(false))
  expect(result.current).toMatchObject({ wrap: null, notReady: true, error: false })
})

test('the 404 of a server with the preview on says the player may build it now; otherwise not', async () => {
  mockFetch.mockRejectedValue(Object.assign(new Error('HTTP 404'), { status: 404, body: { error: 'wrap-not-ready', preview: true } }))
  const { result } = renderHook(() => useWrap(2026))
  await waitFor(() => expect(result.current.notReady).toBe(true))
  expect(result.current.preview).toBe(true)
  mockSession.mockReturnValue(signedIn())
  mockFetch.mockRejectedValue(Object.assign(new Error('HTTP 404'), { status: 404, body: { error: 'wrap-not-ready' } }))
  const off = renderHook(() => useWrap(2026))
  await waitFor(() => expect(off.result.current.notReady).toBe(true))
  expect(off.result.current.preview).toBe(false)
})

test('any other failure is an error, and refetch asks again', async () => {
  mockFetch.mockRejectedValue(Object.assign(new Error('HTTP 500'), { status: 500 }))
  const { result } = renderHook(() => useWrap(2026))
  await waitFor(() => expect(result.current.error).toBe(true))
  expect(result.current.notReady).toBe(false)
  mockFetch.mockResolvedValue({ data: wrapSnapshot(), storySeenAt: '2026-12-25T10:00:00.000Z' })
  result.current.refetch()
  await waitFor(() => expect(result.current.wrap?.storySeenAt).toBe('2026-12-25T10:00:00.000Z'))
})

test('an answer of an older shape is a failed read, never drawn', async () => {
  mockFetch.mockResolvedValue({ data: { ...wrapSnapshot(), version: 0 }, storySeenAt: null })
  const { result } = renderHook(() => useWrap(2026))
  await waitFor(() => expect(result.current.error).toBe(true))
  expect(result.current.wrap).toBeNull()
})

test('asks for nothing while signed out, and loads while the session is being read', () => {
  mockSession.mockReturnValue({ data: null, status: 'loading' })
  const { result, rerender } = renderHook(() => useWrap(2026))
  expect(result.current.isLoading).toBe(true)
  mockSession.mockReturnValue({ data: null, status: 'unauthenticated' })
  rerender()
  expect(mockFetch).not.toHaveBeenCalled()
  expect(result.current.isLoading).toBe(false)
})
