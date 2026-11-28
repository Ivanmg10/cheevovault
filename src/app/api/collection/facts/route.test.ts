jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/collectionFacts', () => ({ loadCollectionFacts: jest.fn() }))

import { getServerSession } from 'next-auth'
import { GET } from './route'
import { loadCollectionFacts } from '@/lib/collectionFacts'

const bodyOf = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('answers the viewer own facts, with the PlayStation account they linked, never cached', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7', psnaccountid: 'acc' } })
  ;(loadCollectionFacts as jest.Mock).mockResolvedValue({ hardest: { 'psn:1': { rarity: 1.6, platinum: true, hardness: 1.4 } }, years: {} })
  const res = await GET()
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ hardest: { 'psn:1': { rarity: 1.6, platinum: true, hardness: 1.4 } }, years: {} })
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(loadCollectionFacts).toHaveBeenCalledWith(7, 'acc')
})

test('signed out is a 401 that asking again will not fix, and reads nothing', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const res = await GET()
  expect(res.status).toBe(401)
  expect(bodyOf(res)).toEqual({ error: 'unauthorized', retryable: false })
  expect(loadCollectionFacts).not.toHaveBeenCalled()
})

test('a database that fails is a 503 to try again, never an empty answer', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: '7' } })
  ;(loadCollectionFacts as jest.Mock).mockRejectedValue(new Error('down'))
  const res = await GET()
  expect(res.status).toBe(503)
  expect(bodyOf(res)).toEqual({ error: 'unavailable', retryable: true })
})
