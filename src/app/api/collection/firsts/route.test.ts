jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/collectionFirsts', () => ({ loadFirsts: jest.fn() }))

import { getServerSession } from 'next-auth'
import { GET } from './route'
import { loadFirsts } from '@/lib/collectionFirsts'

const bodyOf = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('answers the viewer own first days, never stored by anyone else', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7', admin: false } })
  ;(loadFirsts as jest.Mock).mockResolvedValue({ 'steam:620': '2024-05-02' })
  const res = await GET()
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ firsts: { 'steam:620': '2024-05-02' } })
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(loadFirsts).toHaveBeenCalledWith(7, false)
})

test('Xbox games count only for whoever may use Xbox', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7', admin: true } })
  ;(loadFirsts as jest.Mock).mockResolvedValue({})
  await GET()
  expect(loadFirsts).toHaveBeenCalledWith(7, true)
})

test('signed out is a 401 that asking again will not fix, and reads nothing', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const res = await GET()
  expect(res.status).toBe(401)
  expect(bodyOf(res)).toEqual({ error: 'unauthorized', retryable: false })
  expect(loadFirsts).not.toHaveBeenCalled()
})

test('a database that fails is a 503 to try again, never an empty answer', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7' } })
  ;(loadFirsts as jest.Mock).mockRejectedValue(new Error('down'))
  const res = await GET()
  expect(res.status).toBe(503)
  expect(bodyOf(res)).toEqual({ error: 'unavailable', retryable: true })
})
