import { renderHook, waitFor } from '@testing-library/react'
import { useWrapStatus } from './useWrapStatus'

const mockSession = jest.fn()
jest.mock('@/hooks/useAuthSession', () => ({ useAuthSession: () => mockSession() }))

const figures = { achievements: 10, games: 3, finished: 1, covers: [] }
const answer = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body })
let fetchMock: jest.Mock

beforeEach(() => {
  jest.clearAllMocks()
  mockSession.mockReturnValue({ data: { user: { id: 7 } }, status: 'authenticated' })
  fetchMock = jest.fn().mockResolvedValue(answer({ ready: true, seen: false, preview: false, figures }))
  global.fetch = fetchMock as unknown as typeof fetch
})

test('asks for nothing at all without a year: outside the window the header makes no request', async () => {
  const { result } = renderHook(() => useWrapStatus(null))
  await new Promise((r) => setTimeout(r, 20))
  expect(fetchMock).not.toHaveBeenCalled()
  expect(result.current.status).toBeNull()
  expect(result.current.isLoading).toBe(false)
})

test('asks for nothing signed out', async () => {
  mockSession.mockReturnValue({ data: null, status: 'unauthenticated' })
  renderHook(() => useWrapStatus(2026))
  await new Promise((r) => setTimeout(r, 20))
  expect(fetchMock).not.toHaveBeenCalled()
})

test('reads the status of the year and exposes it', async () => {
  const { result } = renderHook(() => useWrapStatus(2026))
  expect(result.current.isLoading).toBe(true)
  await waitFor(() => expect(result.current.status).toEqual({ ready: true, seen: false, preview: false, figures }))
  expect(fetchMock.mock.calls[0][0]).toBe('/api/wrap/2026/status')
  expect(result.current.isLoading).toBe(false)
})

test('a not-ready answer has no figures and is still an answer', async () => {
  fetchMock.mockResolvedValue(answer({ ready: false, seen: false, preview: true }))
  const { result } = renderHook(() => useWrapStatus(2026))
  await waitFor(() => expect(result.current.status).toEqual({ ready: false, seen: false, preview: true }))
})
