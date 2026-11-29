jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/bestPeriods', () => ({ loadBestPeriods: jest.fn() }))

import { getServerSession } from 'next-auth'
import { GET } from './route'
import { loadBestPeriods } from '@/lib/bestPeriods'

const bodyOf = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('answers the viewer own periods, never cached', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7', admin: false } })
  ;(loadBestPeriods as jest.Mock).mockResolvedValue({ ra: { day: null, week: null, month: { start: '2026-10-01', points: 5 } } })
  const res = await GET()
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ periods: { ra: { day: null, week: null, month: { start: '2026-10-01', points: 5 } } } })
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(res.headers.get('Vary')).toBe('Cookie')
  expect(loadBestPeriods).toHaveBeenCalledWith(7, false)
})

test('signed out is a 401 that asking again will not fix, and reads nothing', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const res = await GET()
  expect(res.status).toBe(401)
  expect(bodyOf(res)).toEqual({ error: 'unauthorized', retryable: false })
  expect(loadBestPeriods).not.toHaveBeenCalled()
})

test('a database that fails is a 503 to try again', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7' } })
  ;(loadBestPeriods as jest.Mock).mockRejectedValue(new Error('down'))
  const res = await GET()
  expect(res.status).toBe(503)
  expect(bodyOf(res)).toEqual({ error: 'unavailable', retryable: true })
})
