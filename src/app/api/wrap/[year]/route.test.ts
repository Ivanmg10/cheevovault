jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/wrapStore', () => ({ readWrapSnapshot: jest.fn() }))

import { getServerSession } from 'next-auth'
import { GET } from './route'
import { readWrapSnapshot } from '@/lib/wrapStore'

jest.mock('next-auth', () => ({ getServerSession: jest.fn() }))

const ask = (year: string) => GET({ url: `http://localhost/api/wrap/${year}` } as Request, { params: Promise.resolve({ year }) })
const bodyOf = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: 7 } })
})

test('answers the signed-in player\'s own snapshot, privately', async () => {
  const stored = { data: { version: 1, year: 2026 }, storySeenAt: null }
  ;(readWrapSnapshot as jest.Mock).mockResolvedValue(stored)
  const res = await ask('2026')
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual(stored)
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(readWrapSnapshot).toHaveBeenCalledWith(7, 2026)
})

test('never reads for anyone else: only the session\'s id reaches the store', async () => {
  ;(readWrapSnapshot as jest.Mock).mockResolvedValue({ data: {}, storySeenAt: null })
  await GET({ url: 'http://localhost/api/wrap/2026?user=9&userId=9' } as Request, { params: Promise.resolve({ year: '2026' }) })
  expect((readWrapSnapshot as jest.Mock).mock.calls).toEqual([[7, 2026]])
})

test('refuses a visitor without a session', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const res = await ask('2026')
  expect(res.status).toBe(401)
  expect(readWrapSnapshot).not.toHaveBeenCalled()
})

test('says "not ready" when there is no snapshot, or one of an older shape (the store answers null for both)', async () => {
  ;(readWrapSnapshot as jest.Mock).mockResolvedValue(null)
  const res = await ask('2026')
  expect(res.status).toBe(404)
  expect(bodyOf(res)).toEqual({ error: 'wrap-not-ready', retryable: false })
})

test('with the preview on, the "not ready" says the player may build it now', async () => {
  process.env.WRAP_PREVIEW = 'true'
  ;(readWrapSnapshot as jest.Mock).mockResolvedValue(null)
  const res = await ask('2026')
  expect(res.status).toBe(404)
  expect(bodyOf(res)).toEqual({ error: 'wrap-not-ready', retryable: false, preview: true })
  delete process.env.WRAP_PREVIEW
})

test.each(['abc', '2026.5', '1999', '2040', ''])('a year that is none (%s) is a 400 and reads nothing', async (year) => {
  const res = await ask(year)
  expect(res.status).toBe(400)
  expect(bodyOf(res)).toEqual({ error: 'invalid-year', retryable: false })
  expect(readWrapSnapshot).not.toHaveBeenCalled()
})

test('a failing store is a 500 the client retries', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(readWrapSnapshot as jest.Mock).mockRejectedValue(new Error('db down'))
  const res = await ask('2026')
  expect(res.status).toBe(500)
  expect(bodyOf(res)).toEqual({ error: 'upstream', retryable: true })
})
