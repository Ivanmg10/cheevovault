jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/recentHours', () => ({ loadRecentHours: jest.fn() }))

import { getServerSession } from 'next-auth'
import { GET } from './route'
import { loadRecentHours } from '@/lib/recentHours'

const bodyOf = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('answers the viewer own hours, never cached', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7', psnaccountid: 'acc' } })
  const hours = { ra: [], steam: [{ gameKey: '620', minutes: 90 }], psn: [] }
  ;(loadRecentHours as jest.Mock).mockResolvedValue(hours)
  const res = await GET()
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ hours })
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(loadRecentHours).toHaveBeenCalledWith(7, 'acc')
})

test('no PSN account linked passes null', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7' } })
  ;(loadRecentHours as jest.Mock).mockResolvedValue({ ra: [], steam: [], psn: [] })
  await GET()
  expect(loadRecentHours).toHaveBeenCalledWith(7, null)
})

test('signed out is a 401 that asking again will not fix, and reads nothing', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const res = await GET()
  expect(res.status).toBe(401)
  expect(bodyOf(res)).toEqual({ error: 'unauthorized', retryable: false })
  expect(loadRecentHours).not.toHaveBeenCalled()
})

test('a database that fails is a 503 to try again', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7' } })
  ;(loadRecentHours as jest.Mock).mockRejectedValue(new Error('down'))
  const res = await GET()
  expect(res.status).toBe(503)
  expect(bodyOf(res)).toEqual({ error: 'unavailable', retryable: true })
})
