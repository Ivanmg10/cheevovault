jest.mock('@/lib/wrapJob', () => ({ runWrapPass: jest.fn() }))

import { NextRequest } from 'next/server'
import { GET } from './route'
import { runWrapPass } from '@/lib/wrapJob'

const call = (query = '', auth: string | null = 'Bearer shh') =>
  GET(new NextRequest(`http://x/api/cron/wrap${query}`, { headers: auth ? { authorization: auth } : {} }) as never) as unknown as Promise<{ status: number; data: unknown }>

const run = { year: 2026, pass: 1, built: 3, skipped: 0, remaining: false, compared: 3 }

beforeEach(() => {
  jest.clearAllMocks()
  jest.useFakeTimers()
  process.env.CRON_SECRET = 'shh'
  ;(runWrapPass as jest.Mock).mockResolvedValue(run)
})

afterEach(() => jest.useRealTimers())
afterAll(() => {
  delete process.env.CRON_SECRET
})

test('does nothing outside its two windows', async () => {
  jest.setSystemTime(Date.UTC(2026, 10, 21, 12))
  const res = await call()
  expect(res.status).toBe(200)
  expect(res.data).toEqual({ skipped: 'outside-window' })
  expect(runWrapPass).not.toHaveBeenCalled()
})

test('runs pass 1 from 24 December 10:00 UTC and pass 2 from 25 December 12:00 UTC', async () => {
  jest.setSystemTime(Date.UTC(2026, 11, 24, 10, 0, 30))
  expect((await call()).data).toEqual(run)
  expect(runWrapPass).toHaveBeenLastCalledWith(2026, 1, expect.any(Number))
  jest.setSystemTime(Date.UTC(2026, 11, 25, 12, 0, 30))
  await call()
  expect(runWrapPass).toHaveBeenLastCalledWith(2026, 2, expect.any(Number))
})

test('forced, it runs outside the windows, with the pass and year asked for', async () => {
  jest.setSystemTime(Date.UTC(2026, 10, 21, 12))
  await call('?force=1')
  expect(runWrapPass).toHaveBeenLastCalledWith(2026, 1, expect.any(Number))
  await call('?force=1&pass=2&year=2027')
  expect(runWrapPass).toHaveBeenLastCalledWith(2027, 2, expect.any(Number))
})

test('refuses without the secret, and runs nowhere without one set', async () => {
  jest.setSystemTime(Date.UTC(2026, 11, 24, 11))
  expect((await call('', 'Bearer nope')).status).toBe(401)
  expect((await call('?force=1', null)).status).toBe(401)
  delete process.env.CRON_SECRET
  expect((await call()).status).toBe(503)
  expect(runWrapPass).not.toHaveBeenCalled()
})

test('a failure is a 500', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  jest.setSystemTime(Date.UTC(2026, 11, 24, 11))
  ;(runWrapPass as jest.Mock).mockRejectedValue(new Error('db'))
  expect((await call()).status).toBe(500)
})
