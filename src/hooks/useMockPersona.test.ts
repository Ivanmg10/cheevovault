import { act, renderHook, waitFor } from '@testing-library/react'
import { getSession, signIn, signOut } from 'next-auth/react'
import { useMockPersona } from './useMockPersona'

jest.mock('next-auth/react', () => ({ getSession: jest.fn(), signIn: jest.fn(), signOut: jest.fn() }))

const first = { username: 'admin', password: 'fake', label: 'Admin', color: 'warning', landing: '/' }
const second = { ...first, username: 'new', landing: '/welcome' }
const navigate = jest.fn()
const mount = () => renderHook(() => useMockPersona(navigate), { reactStrictMode: true })
const session = (name: string) => (getSession as jest.Mock).mockResolvedValue({ user: { name } })

beforeEach(() => {
  jest.clearAllMocks()
  jest.replaceProperty(process, 'env', { ...process.env, NEXT_PUBLIC_MOCK_PERSONAS: JSON.stringify([first, second]) })
  localStorage.clear()
  sessionStorage.clear()
  jest.mocked(getSession).mockResolvedValue(null)
  jest.mocked(signIn).mockResolvedValue({ ok: true, error: null, status: 200, url: '/' })
})

afterEach(() => {
  jest.restoreAllMocks()
  history.replaceState(null, '', '/')
})

test('signs in once and reloads the current page', async () => {
  mount()
  await waitFor(() => expect(navigate).toHaveBeenCalledWith(null))
  expect(signIn).toHaveBeenCalledTimes(1)
  expect(signIn).toHaveBeenCalledWith('credentials', { redirect: false, username: 'admin', password: 'fake' })
  expect(signOut).not.toHaveBeenCalled()
})

test.each([['%2Fgames', '/games'], ['%2F%2Fexample.com', '/']])('returns from auth through safeNext for %s', async (next, path) => {
  history.replaceState(null, '', '/authPage?next=' + next)
  session('other')
  mount()
  await waitFor(() => expect(navigate).toHaveBeenCalledWith(path))
  expect(signOut).toHaveBeenCalledWith({ redirect: false })
  expect(jest.mocked(signOut).mock.invocationCallOrder[0]).toBeLessThan(jest.mocked(signIn).mock.invocationCallOrder[0])
})

test('a matching session stays put until an explicit choice', async () => {
  session('admin')
  const { result } = mount()
  await waitFor(() => expect(result.current.busy).toBe(false))
  expect(signIn).not.toHaveBeenCalled()
  expect(signOut).not.toHaveBeenCalled()
  expect(navigate).not.toHaveBeenCalled()
  act(() => result.current.choose('new'))
  await waitFor(() => expect(navigate).toHaveBeenCalledWith('/welcome'))
  expect(localStorage.getItem('cv-mock-persona')).toBe('new')
  expect(signIn).toHaveBeenCalledTimes(1)
})

test('signed-out clears an existing session', async () => {
  session('admin')
  localStorage.setItem('cv-mock-persona', 'signed-out')
  mount()
  await waitFor(() => expect(navigate).toHaveBeenCalledWith(null))
  expect(signOut).toHaveBeenCalledWith({ redirect: false })
  expect(signIn).not.toHaveBeenCalled()
})

test('a refused sign-in is visible and cannot loop on remount', async () => {
  jest.mocked(signIn).mockResolvedValue(undefined)
  const firstLoad = mount()
  await waitFor(() => expect(firstLoad.result.current.error).toBeTruthy())
  firstLoad.unmount()
  const retry = mount()
  await waitFor(() => expect(retry.result.current.error).toBeTruthy())
  expect(signIn).toHaveBeenCalledTimes(1)
  expect(navigate).not.toHaveBeenCalled()
})

test('a session error can be retried by explicitly selecting the same persona', async () => {
  jest.mocked(getSession).mockRejectedValue(new Error('offline'))
  const { result } = mount()
  await waitFor(() => expect(result.current.error).toBe(true))
  jest.mocked(getSession).mockResolvedValue(null)
  act(() => result.current.choose('admin'))
  await waitFor(() => expect(navigate).toHaveBeenCalledWith('/'))
  expect(result.current.error).toBe(false)
})

test.each(['', 'bad', '[{}]', '[]'])('invalid personas leave only signed out (%s)', async raw => {
  process.env.NEXT_PUBLIC_MOCK_PERSONAS = raw
  const { result } = mount()
  await waitFor(() => expect(result.current.busy).toBe(false))
  expect(result.current.personas.map(p => p.username)).toEqual(['signed-out'])
})
