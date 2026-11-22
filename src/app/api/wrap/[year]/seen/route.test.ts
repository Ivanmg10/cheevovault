jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/wrapStore', () => ({ markWrapStorySeen: jest.fn() }))
jest.mock('next-auth', () => ({ getServerSession: jest.fn() }))

import { getServerSession } from 'next-auth'
import { markWrapStorySeen } from '@/lib/wrapStore'
import { POST } from './route'

const ask = (year: string) => POST({ url: `http://localhost/api/wrap/${year}/seen` } as Request, { params: Promise.resolve({ year }) })
const bodyOf = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: 7 } })
  ;(markWrapStorySeen as jest.Mock).mockResolvedValue('marked')
})

test('marks the session\'s own story as seen', async () => {
  const res = await ask('2026')
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ seen: true })
  expect(markWrapStorySeen).toHaveBeenCalledWith(7, 2026)
})

test('is idempotent: a story already seen answers the same and changes nothing', async () => {
  ;(markWrapStorySeen as jest.Mock).mockResolvedValue('already')
  const first = await ask('2026')
  const second = await ask('2026')
  expect([first.status, second.status]).toEqual([200, 200])
  expect(bodyOf(second)).toEqual({ seen: true })
})

test('never marks anyone else\'s: only the session\'s id reaches the store', async () => {
  await POST({ url: 'http://localhost/api/wrap/2026/seen?user=9&userId=9' } as Request, { params: Promise.resolve({ year: '2026' }) })
  expect((markWrapStorySeen as jest.Mock).mock.calls).toEqual([[7, 2026]])
})

test('refuses a visitor without a session', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const res = await ask('2026')
  expect(res.status).toBe(401)
  expect(markWrapStorySeen).not.toHaveBeenCalled()
})

test('with no wrap built there is nothing to mark: 404 wrap-not-ready, not retryable', async () => {
  ;(markWrapStorySeen as jest.Mock).mockResolvedValue('none')
  const res = await ask('2026')
  expect(res.status).toBe(404)
  expect(bodyOf(res)).toEqual({ error: 'wrap-not-ready', retryable: false })
})

test.each(['abc', '2026.5', '1999', '2040'])('a year that is none (%s) is a 400 and marks nothing', async (year) => {
  const res = await ask(year)
  expect(res.status).toBe(400)
  expect(bodyOf(res)).toEqual({ error: 'invalid-year', retryable: false })
  expect(markWrapStorySeen).not.toHaveBeenCalled()
})

test('a failing store is a 500 the client retries', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(markWrapStorySeen as jest.Mock).mockRejectedValue(new Error('db down'))
  const res = await ask('2026')
  expect(res.status).toBe(500)
  expect(bodyOf(res)).toEqual({ error: 'upstream', retryable: true })
})
