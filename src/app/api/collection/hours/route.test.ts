jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/collectionHours', () => ({ loadCollectionHours: jest.fn() }))

import { getServerSession } from 'next-auth'
import { GET } from './route'
import { loadCollectionHours } from '@/lib/collectionHours'

const bodyOf = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('answers the viewer own rows, never cached', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7' } })
  ;(loadCollectionHours as jest.Mock).mockResolvedValue({ 'steam:620': [['2026-11-21', 600]] })
  const res = await GET()
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ rows: { 'steam:620': [['2026-11-21', 600]] } })
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(loadCollectionHours).toHaveBeenCalledWith(7)
})

test('signed out is a 401 that asking again will not fix, and reads nothing', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const res = await GET()
  expect(res.status).toBe(401)
  expect(bodyOf(res)).toEqual({ error: 'unauthorized', retryable: false })
  expect(loadCollectionHours).not.toHaveBeenCalled()
})

test('a database that fails is a 503 to try again, never an empty answer', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7' } })
  ;(loadCollectionHours as jest.Mock).mockRejectedValue(new Error('down'))
  const res = await GET()
  expect(res.status).toBe(503)
  expect(bodyOf(res)).toEqual({ error: 'unavailable', retryable: true })
})
