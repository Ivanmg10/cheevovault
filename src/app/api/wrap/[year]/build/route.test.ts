jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/attemptLimit', () => ({ reserveAttempt: jest.fn() }))
jest.mock('@/lib/wrapBuild', () => ({
  buildWrap: jest.fn(),
  WrapUnavailable: class extends Error {
    failed: string[]
    constructor(failed: string[]) {
      super('unavailable')
      this.failed = failed
    }
  },
}))
jest.mock('@/lib/wrapStore', () => ({ saveWrapSnapshot: jest.fn() }))
jest.mock('next-auth', () => ({ getServerSession: jest.fn() }))

import { getServerSession } from 'next-auth'
import { reserveAttempt } from '@/lib/attemptLimit'
import { buildWrap, WrapUnavailable } from '@/lib/wrapBuild'
import { saveWrapSnapshot } from '@/lib/wrapStore'
import { POST } from './route'

const ask = (year: string) => POST({} as Request, { params: Promise.resolve({ year }) })
const bodyOf = (res: unknown) => (res as { data: unknown }).data
const release = jest.fn(async () => {})
const snapshot = { unlocks: [1, 2, 3], gamesPlayed: 2, completed: [1], platforms: ['ra'], failed: [] }

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  process.env.WRAP_PREVIEW = 'true'
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: 7 } })
  ;(reserveAttempt as jest.Mock).mockResolvedValue({ allowed: true, release })
  ;(buildWrap as jest.Mock).mockResolvedValue(snapshot)
  ;(saveWrapSnapshot as jest.Mock).mockResolvedValue(true)
})
afterAll(() => {
  delete process.env.WRAP_PREVIEW
})

test('builds the signed-in player\'s own preview (pass 0) and answers the counts, never the wrap', async () => {
  const res = await ask('2026')
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ saved: true, counts: { unlocks: 3, games: 2, completed: 1, platforms: ['ra'], failed: [] } })
  expect(buildWrap).toHaveBeenCalledWith(7, 2026, 0)
  expect(saveWrapSnapshot).toHaveBeenCalledWith(7, snapshot)
  expect(reserveAttempt).toHaveBeenCalledWith('wrap-build', 'user:7')
  expect(release).not.toHaveBeenCalled()
})

test('refuses a visitor without a session', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  expect((await ask('2026')).status).toBe(401)
  expect(buildWrap).not.toHaveBeenCalled()
})

test.each([undefined, 'false', '1'])('with the preview off (%s) it is a 403 and builds nothing', async (value) => {
  if (value === undefined) delete process.env.WRAP_PREVIEW
  else process.env.WRAP_PREVIEW = value
  const res = await ask('2026')
  expect(res.status).toBe(403)
  expect(bodyOf(res)).toEqual({ error: 'wrap-preview-off', retryable: false })
  expect(reserveAttempt).not.toHaveBeenCalled()
  expect(buildWrap).not.toHaveBeenCalled()
})

test.each(['abc', '1999', '2040'])('a year that is none (%s) is a 400', async (year) => {
  const res = await ask(year)
  expect(res.status).toBe(400)
  expect(bodyOf(res)).toEqual({ error: 'invalid-year', retryable: false })
  expect(buildWrap).not.toHaveBeenCalled()
})

test('past the hourly limit it is a 429, builds nothing and does not count the refusal', async () => {
  ;(reserveAttempt as jest.Mock).mockResolvedValue({ allowed: false, release })
  const res = await ask('2026')
  expect(res.status).toBe(429)
  expect(bodyOf(res)).toEqual({ error: 'too-many', retryable: false })
  expect(buildWrap).not.toHaveBeenCalled()
  expect(release).toHaveBeenCalled()
})

test('nothing linked is a 409 that does not count against the limit', async () => {
  ;(buildWrap as jest.Mock).mockResolvedValue(null)
  const res = await ask('2026')
  expect(res.status).toBe(409)
  expect(bodyOf(res)).toEqual({ error: 'nothing-linked', retryable: false })
  expect(saveWrapSnapshot).not.toHaveBeenCalled()
  expect(release).toHaveBeenCalled()
})

test('a real snapshot already kept is never replaced by a preview: 409', async () => {
  ;(saveWrapSnapshot as jest.Mock).mockResolvedValue(false)
  const res = await ask('2026')
  expect(res.status).toBe(409)
  expect(bodyOf(res)).toEqual({ error: 'wrap-already-built', retryable: false })
})

test('every platform failing is a retryable 503', async () => {
  ;(buildWrap as jest.Mock).mockRejectedValue(new WrapUnavailable(['ra']))
  const res = await ask('2026')
  expect(res.status).toBe(503)
  expect(bodyOf(res)).toEqual({ error: 'wrap-unavailable', retryable: true, failed: ['ra'] })
  expect(release).toHaveBeenCalled()
})

test('an unexpected failure is a retryable 500 that does not spend a try', async () => {
  ;(buildWrap as jest.Mock).mockRejectedValue(new Error('db down'))
  const res = await ask('2026')
  expect(res.status).toBe(500)
  expect(bodyOf(res)).toEqual({ error: 'upstream', retryable: true })
  expect(release).toHaveBeenCalled()
})
