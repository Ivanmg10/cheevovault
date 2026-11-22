jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/playtimeDays', () => ({ loadKnownPlaytime: jest.fn() }))

import { getServerSession } from 'next-auth'
import { loadKnownPlaytime } from '@/lib/playtimeDays'
import { GET } from './route'

const bodyOf = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7' } })
})

test("answers the session user's own known hours, privately and briefly cached", async () => {
  ;(loadKnownPlaytime as jest.Mock).mockResolvedValue({ total: 150, games: { '5': 120, '9': 30 } })
  const res = await GET()
  expect(res.status).toBe(200)
  expect(loadKnownPlaytime).toHaveBeenCalledWith('7', 'ra')
  expect(bodyOf(res)).toEqual({ total: 150, games: { '5': 120, '9': 30 } })
  expect(res.headers.get('Cache-Control')).toBe('private, max-age=60')
})

test('401 when signed out, and nothing is read', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  expect((await GET()).status).toBe(401)
  expect(loadKnownPlaytime).not.toHaveBeenCalled()
})

test('a table that cannot be read is a 503 the client retries', async () => {
  ;(loadKnownPlaytime as jest.Mock).mockRejectedValue(new Error('no table'))
  const res = await GET()
  expect(res.status).toBe(503)
  expect(bodyOf(res)).toEqual({ error: 'unavailable', retryable: true })
})
