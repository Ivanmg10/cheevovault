jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/wrapStore', () => ({ readWrapStatus: jest.fn() }))
jest.mock('next-auth', () => ({ getServerSession: jest.fn() }))

import { getServerSession } from 'next-auth'
import { GET } from './route'
import { readWrapStatus } from '@/lib/wrapStore'

const ask = (year: string) => GET({ url: `http://localhost/api/wrap/${year}/status` } as Request, { params: Promise.resolve({ year }) })
const bodyOf = (res: unknown) => (res as { data: unknown }).data

const figures = {
  achievements: 2102,
  games: 64,
  finished: 11,
  covers: [{ source: 'ra', id: 1, console: 'SNES', art: '/Images/1.png' }],
}

beforeEach(() => {
  jest.clearAllMocks()
  delete process.env.WRAP_PREVIEW
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: 7 } })
})

test('answers ready with the banner\'s figures, for the session\'s own player, privately', async () => {
  ;(readWrapStatus as jest.Mock).mockResolvedValue({ seen: false, figures })
  const res = await ask('2026')
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ ready: true, seen: false, preview: false, figures })
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(readWrapStatus).toHaveBeenCalledWith(7, 2026)
})

test('says whether the story was seen', async () => {
  ;(readWrapStatus as jest.Mock).mockResolvedValue({ seen: true, figures })
  expect(bodyOf(await ask('2026'))).toMatchObject({ ready: true, seen: true })
})

test('with nothing built it is a 200 "not ready", without figures', async () => {
  ;(readWrapStatus as jest.Mock).mockResolvedValue(null)
  const res = await ask('2026')
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ ready: false, seen: false, preview: false })
})

test('carries whether the preview is on', async () => {
  process.env.WRAP_PREVIEW = 'true'
  ;(readWrapStatus as jest.Mock).mockResolvedValue(null)
  expect(bodyOf(await ask('2026'))).toMatchObject({ preview: true })
})

test('refuses a visitor without a session, and a year with no colour pair', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  expect((await ask('2026')).status).toBe(401)
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: 7 } })
  expect((await ask('1999')).status).toBe(400)
  expect((await ask('abc')).status).toBe(400)
  expect(readWrapStatus).not.toHaveBeenCalled()
})

test('a failing read is a retryable 500, logged', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(readWrapStatus as jest.Mock).mockRejectedValue(new Error('db down'))
  const res = await ask('2026')
  expect(res.status).toBe(500)
  expect(bodyOf(res)).toEqual({ error: 'upstream', retryable: true })
  log.mockRestore()
})
