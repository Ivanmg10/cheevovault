jest.mock('next-auth/react', () => ({ getSession: jest.fn() }))
jest.mock('next/navigation', () => ({ useRouter: () => mockRouter }))

import { renderHook } from '@testing-library/react'
import { getSession } from 'next-auth/react'
import type { Session } from 'next-auth'
import { useSessionRecovery } from './useSessionRecovery'

const NOW = 1_800_000_000_000
const MARK = 'session-recovery-at'
const SESSION = { user: { id: '1' } } as Session
const read = jest.mocked(getSession)
const mockRouter = { replace: jest.fn() }

// jsdom locks window.location and its methods, so stub the implementation they call.
const impl = Object.getOwnPropertySymbols(window.location).find(key => key.description === 'impl')!
const location = Reflect.get(window.location, impl) as Location

beforeEach(() => {
  jest.spyOn(Date, 'now').mockReturnValue(NOW)
  jest.spyOn(location, 'reload').mockImplementation(() => {})
  mockRouter.replace.mockClear()
  read.mockResolvedValue(SESSION)
})

afterEach(() => {
  jest.restoreAllMocks()
  read.mockReset()
  sessionStorage.clear()
})

test('inactive recovery does not read the session', () => {
  renderHook(() => useSessionRecovery(false))
  expect(read).not.toHaveBeenCalled()
})

test('a recovered session reloads once and records the time', async () => {
  renderHook(() => useSessionRecovery(true))
  await Promise.resolve()
  expect(read).toHaveBeenCalledTimes(1)
  expect(location.reload).toHaveBeenCalledTimes(1)
  expect(sessionStorage.getItem(MARK)).toBe(String(NOW))
  expect(mockRouter.replace).not.toHaveBeenCalled()
})

test('a recent reload sends the browser to sign in', async () => {
  sessionStorage.setItem(MARK, String(NOW - 59_999))
  renderHook(() => useSessionRecovery(true))
  await Promise.resolve()
  expect(mockRouter.replace).toHaveBeenCalledWith('/authPage')
  expect(location.reload).not.toHaveBeenCalled()
})

test('a minute later another reload is allowed', async () => {
  sessionStorage.setItem(MARK, String(NOW - 60_000))
  renderHook(() => useSessionRecovery(true))
  await Promise.resolve()
  expect(location.reload).toHaveBeenCalledTimes(1)
})

test('blocked storage cannot start a reload loop', async () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
  renderHook(() => useSessionRecovery(true))
  await Promise.resolve()
  expect(mockRouter.replace).toHaveBeenCalledWith('/authPage')
  expect(location.reload).not.toHaveBeenCalled()
})

test.each(['missing', 'rejected'])('a %s session read goes to sign in', async outcome => {
  if (outcome === 'missing') read.mockResolvedValueOnce(null)
  else read.mockRejectedValueOnce(new Error('offline'))
  renderHook(() => useSessionRecovery(true))
  await Promise.resolve()
  await Promise.resolve()
  expect(mockRouter.replace).toHaveBeenCalledWith('/authPage')
  expect(location.reload).not.toHaveBeenCalled()
})

test('unmounting before the answer cancels navigation', async () => {
  const { unmount } = renderHook(() => useSessionRecovery(true))
  unmount()
  await Promise.resolve()
  expect(location.reload).not.toHaveBeenCalled()
  expect(mockRouter.replace).not.toHaveBeenCalled()
  expect(sessionStorage.getItem(MARK)).toBeNull()
})
