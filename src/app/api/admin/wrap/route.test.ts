jest.mock('@/lib/adminAuth', () => ({ requireAdmin: jest.fn(), logAdminAction: jest.fn() }))
jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))
jest.mock('@/lib/wrapBuild', () => ({
  buildWrap: jest.fn(),
  WrapUnavailable: class WrapUnavailable extends Error {
    failed: string[]
    constructor(failed: string[]) {
      super('unavailable')
      this.failed = failed
    }
  },
}))
jest.mock('@/lib/wrapJob', () => ({ runWrapPass: jest.fn() }))
jest.mock('@/lib/wrapStore', () => ({ saveWrapSnapshot: jest.fn() }))

import { logAdminAction, requireAdmin } from '@/lib/adminAuth'
import { queryRows } from '@/lib/queryRows'
import { buildWrap, WrapUnavailable } from '@/lib/wrapBuild'
import { runWrapPass } from '@/lib/wrapJob'
import { saveWrapSnapshot } from '@/lib/wrapStore'
import { POST } from './route'

const admin = { id: '1', username: 'boss', pwv: 'x' }
const post = (body: unknown) => POST({ json: async () => body } as Request) as unknown as Promise<{ status: number; data: unknown }>
const snapshot = { unlocks: [1, 2, 3], gamesPlayed: 2, completed: [1], platforms: ['ra'], failed: [], secret: 'never answered' }

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(requireAdmin as jest.Mock).mockResolvedValue({ ok: true, admin })
  ;(queryRows as jest.Mock).mockResolvedValue([{ id: 4, username: 'ana' }])
  ;(buildWrap as jest.Mock).mockResolvedValue(snapshot)
  ;(saveWrapSnapshot as jest.Mock).mockResolvedValue(true)
})

test('refuses whoever is not an unlocked admin, before anything is built', async () => {
  ;(requireAdmin as jest.Mock).mockResolvedValue({ ok: false, response: { status: 403 } })
  expect((await post({ userId: 4 })).status).toBe(403)
  expect(buildWrap).not.toHaveBeenCalled()
  expect(runWrapPass).not.toHaveBeenCalled()
})

test('builds one player\'s snapshot outside the window, logs it, and answers counts only', async () => {
  const res = await post({ userId: 4, year: 2026, pass: 2 })
  expect(buildWrap).toHaveBeenCalledWith(4, 2026, 2)
  expect(saveWrapSnapshot).toHaveBeenCalledWith(4, snapshot)
  expect(res.data).toEqual({ saved: true, counts: { unlocks: 3, games: 2, completed: 1, platforms: ['ra'], failed: [] } })
  expect(JSON.stringify(res.data)).not.toContain('never answered')
  expect(logAdminAction).toHaveBeenCalledWith(admin, 'wrap-build', { id: 4, username: 'ana' }, { year: 2026, pass: 2, saved: true })
})

test('"all" runs the same resumable pass the cron runs', async () => {
  ;(runWrapPass as jest.Mock).mockResolvedValue({ built: 5, remaining: true })
  const res = await post({ all: true })
  expect(runWrapPass).toHaveBeenCalledWith(new Date().getUTCFullYear(), 1, expect.any(Number))
  expect(res.data).toEqual({ built: 5, remaining: true })
  expect(logAdminAction).toHaveBeenCalledWith(admin, 'wrap-build', null, expect.objectContaining({ all: true, built: 5 }))
})

test('a bad body is a 400, an unknown user a 404, nothing to read a 502', async () => {
  expect((await post(null)).status).toBe(400)
  expect((await post({ userId: '4' })).status).toBe(400)
  expect((await post({ userId: 4, pass: 3 })).status).toBe(400)
  expect((await post({ userId: 4, year: 1999 })).status).toBe(400)
  ;(queryRows as jest.Mock).mockResolvedValue([])
  expect((await post({ userId: 4 })).status).toBe(404)
  ;(queryRows as jest.Mock).mockResolvedValue([{ id: 4, username: 'ana' }])
  ;(buildWrap as jest.Mock).mockRejectedValue(new WrapUnavailable(['ra']))
  const res = await post({ userId: 4 })
  expect(res.status).toBe(502)
  expect(res.data).toEqual({ error: 'unavailable', failed: ['ra'] })
})

test('a player with nothing linked is not an error: nothing saved', async () => {
  ;(buildWrap as jest.Mock).mockResolvedValue(null)
  const res = await post({ userId: 4 })
  expect(res.data).toEqual({ saved: false, counts: null })
  expect(saveWrapSnapshot).not.toHaveBeenCalled()
})

test('an unexpected failure is a 500', async () => {
  ;(buildWrap as jest.Mock).mockRejectedValue(new Error('db'))
  expect((await post({ userId: 4 })).status).toBe(500)
})
