import { act, renderHook } from '@testing-library/react'
import { useWrapSeen } from './useWrapSeen'

const mockStatus = jest.fn()
jest.mock('@/hooks/useAuthSession', () => ({ useAuthSession: () => ({ status: mockStatus() }) }))

const fetchMock = jest.fn()
const ok = { ok: true, status: 200 }

beforeEach(() => {
  jest.useFakeTimers()
  fetchMock.mockReset()
  global.fetch = fetchMock as unknown as typeof fetch
  mockStatus.mockReturnValue('authenticated')
  jest.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => jest.useRealTimers())

const run = async (call: () => Promise<void>) => {
  const done = call()
  await act(async () => {
    await jest.advanceTimersByTimeAsync(2000)
    await done
  })
}

test('sends the mark once, however many times it is asked', async () => {
  fetchMock.mockResolvedValue(ok)
  const { result } = renderHook(() => useWrapSeen(2026))
  await run(() => result.current())
  await run(() => result.current())
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(fetchMock).toHaveBeenCalledWith('/api/wrap/2026/seen', { method: 'POST' })
})

test('does nothing without a session', async () => {
  mockStatus.mockReturnValue('unauthenticated')
  const { result } = renderHook(() => useWrapSeen(2026))
  await run(() => result.current())
  expect(fetchMock).not.toHaveBeenCalled()
})

test('a server error or a network error is logged and tried once more', async () => {
  fetchMock.mockResolvedValueOnce({ ok: false, status: 500 }).mockRejectedValueOnce(new Error('offline'))
  const { result } = renderHook(() => useWrapSeen(2026))
  await run(() => result.current())
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(console.error).toHaveBeenCalledTimes(2)
})

test('a retry that works ends it', async () => {
  fetchMock.mockResolvedValueOnce({ ok: false, status: 503 }).mockResolvedValueOnce(ok)
  const { result } = renderHook(() => useWrapSeen(2026))
  await run(() => result.current())
  await run(() => result.current())
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

test('a 4xx is not retried, and a later call may ask again', async () => {
  fetchMock.mockResolvedValue({ ok: false, status: 404 })
  const { result } = renderHook(() => useWrapSeen(2026))
  await run(() => result.current())
  expect(fetchMock).toHaveBeenCalledTimes(1)
  await run(() => result.current())
  expect(fetchMock).toHaveBeenCalledTimes(2)
})
