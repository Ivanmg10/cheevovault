import { renderHook, waitFor } from '@testing-library/react'
import { fetchWithRetry } from '@/lib/fetchWithRetry'
import { useAuthSession } from '@/hooks/useAuthSession'
import { usePsnAdminAlerts } from './usePsnAdminAlerts'

jest.mock('@/hooks/useAuthSession', () => ({ useAuthSession: jest.fn() }))
jest.mock('@/lib/fetchWithRetry', () => ({
  ...jest.requireActual('@/lib/fetchWithRetry'),
  fetchWithRetry: jest.fn(),
}))

const read = fetchWithRetry as jest.Mock
const as = (admin: boolean | undefined) =>
  (useAuthSession as jest.Mock).mockReturnValue({ status: 'authenticated', data: { user: { id: '3', admin } } })

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('an admin reads the problems', async () => {
  as(true)
  const problems = [{ env: null, label: 'pool-1', kind: 'quarantined' }]
  read.mockResolvedValue({ problems })
  const { result } = renderHook(() => usePsnAdminAlerts())
  await waitFor(() => expect(result.current).toEqual(problems))
  expect(read).toHaveBeenCalledWith('/api/admin/psn/alerts')
})

test('anyone else never calls it', () => {
  as(undefined)
  const { result } = renderHook(() => usePsnAdminAlerts())
  expect(read).not.toHaveBeenCalled()
  expect(result.current).toEqual([])
})
