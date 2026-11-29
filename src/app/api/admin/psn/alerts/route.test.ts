jest.mock('@/lib/adminAuth', () => ({ requireAdminRole: jest.fn(), requireAdmin: jest.fn() }))
jest.mock('@/lib/psnAdminAlerts', () => ({ loadPsnAdminProblems: jest.fn() }))

import { NextResponse } from 'next/server'
import { GET } from './route'
import { requireAdmin, requireAdminRole } from '@/lib/adminAuth'
import { loadPsnAdminProblems } from '@/lib/psnAdminAlerts'

const data = (res: unknown) => (res as { data: unknown }).data

beforeEach(() => {
  jest.clearAllMocks()
  ;(requireAdminRole as jest.Mock).mockResolvedValue({ ok: true, admin: { id: '1', username: 'ivan', pwv: 'x' } })
})

test('answers only labels, kinds, days and dates, with the role alone (no unlock)', async () => {
  const problems = [
    { env: 'PRO', label: 'PSN-1', kind: 'quarantined' },
    { env: null, label: 'PSN-2', kind: 'npsso', daysLeft: 3, expiresAt: 1_800_000_000_000 },
  ]
  ;(loadPsnAdminProblems as jest.Mock).mockResolvedValue(problems)
  const res = await GET()
  expect(res.status).toBe(200)
  expect(data(res)).toEqual({ problems })
  expect(res.headers.get('Cache-Control')).toBe('no-store')
  const text = JSON.stringify(data(res)).toLowerCase()
  for (const secret of ['npssoexpiresat', 'hint', 'onlineid', 'avatar', 'token']) expect(text).not.toContain(secret)
  expect(Object.keys((data(res) as { problems: object[] }).problems[1]).sort()).toEqual(['daysLeft', 'env', 'expiresAt', 'kind', 'label'])
  expect(requireAdmin).not.toHaveBeenCalled()
})

test('a signed-out or non-admin visitor gets the refusal and reads nothing', async () => {
  ;(requireAdminRole as jest.Mock).mockResolvedValue({ ok: false, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) })
  expect((await GET()).status).toBe(403)
  expect(loadPsnAdminProblems).not.toHaveBeenCalled()
})

test('a failure is a 500 with a code', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(loadPsnAdminProblems as jest.Mock).mockRejectedValue(new Error('down'))
  const res = await GET()
  expect(res.status).toBe(500)
  expect(data(res)).toEqual({ error: 'failed' })
  ;(console.error as jest.Mock).mockRestore()
})
