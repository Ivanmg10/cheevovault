jest.mock('@/lib/psnPoolStatus', () => ({ psnPoolStatus: jest.fn(), prePoolStatus: jest.fn(), psnPoolEnv: jest.fn() }))

import { loadPsnAdminProblems, psnAdminProblems } from './psnAdminAlerts'
import { prePoolStatus, psnPoolEnv, psnPoolStatus } from '@/lib/psnPoolStatus'
import { DAY_MS, NOW, psnAccount, psnStatus } from '@/test-utils/psnPoolFixtures'

const local = (...accounts: ReturnType<typeof psnAccount>[]) => psnAdminProblems(psnStatus(accounts), null, NOW)

describe('psnAdminProblems', () => {
  test('a healthy pool has none', () => {
    expect(local(psnAccount())).toEqual([])
  })

  test('a quarantined account', () => {
    expect(local(psnAccount({ status: 'quarantined', label: 'PSN-2' }))).toEqual([{ env: null, label: 'PSN-2', kind: 'quarantined' }])
  })

  test('an NPSSO at 7 days is in and at 8 days is out', () => {
    const at7 = NOW + 7 * DAY_MS + 1000
    expect(local(psnAccount({ npssoExpiresAt: at7 }))).toEqual([{ env: null, label: 'PSN-1', kind: 'npsso', daysLeft: 7, expiresAt: at7 }])
    expect(local(psnAccount({ npssoExpiresAt: NOW + 8 * DAY_MS + 1000 }))).toEqual([])
  })

  test('0 days left, and an expired one, are today', () => {
    const at = NOW + 3_600_000
    expect(local(psnAccount({ npssoExpiresAt: at }))[0]).toMatchObject({ kind: 'npsso', daysLeft: 0, expiresAt: at })
    expect(local(psnAccount({ npssoExpiresAt: NOW - DAY_MS }))[0]).toMatchObject({ kind: 'npsso', daysLeft: 0 })
  })

  test('an account with no date is not a problem', () => {
    expect(local(psnAccount({ npssoExpiresAt: null }))).toEqual([])
  })

  test('a paused account is skipped, even quarantined-looking or about to expire', () => {
    expect(local(psnAccount({ status: 'paused', npssoExpiresAt: NOW + DAY_MS }))).toEqual([])
  })

  test('one account can have both problems', () => {
    const problems = local(psnAccount({ status: 'quarantined', npssoExpiresAt: NOW + 2 * DAY_MS + 1000 }))
    expect(problems.map((p) => p.kind)).toEqual(['quarantined', 'npsso'])
  })

  test('carries the env it was given', () => {
    expect(psnAdminProblems(psnStatus([psnAccount({ status: 'quarantined' })]), 'PRE', NOW)[0].env).toBe('PRE')
  })
})

describe('loadPsnAdminProblems', () => {
  const bad = psnStatus([psnAccount({ status: 'quarantined', label: 'PRO-1' })])
  const preBad = psnStatus([psnAccount({ status: 'quarantined', label: 'PRE-1' })])

  beforeEach(() => {
    jest.clearAllMocks()
    ;(psnPoolStatus as jest.Mock).mockResolvedValue(bad)
    ;(prePoolStatus as jest.Mock).mockResolvedValue(preBad)
  })

  test('on production pre is added, with its own env', async () => {
    ;(psnPoolEnv as jest.Mock).mockReturnValue('PRO')
    const problems = await loadPsnAdminProblems(NOW)
    expect(problems.map((p) => [p.env, p.label])).toEqual([['PRO', 'PRO-1'], ['PRE', 'PRE-1']])
  })

  test('on pre or locally only the own pool is read', async () => {
    for (const env of ['PRE', null]) {
      ;(psnPoolEnv as jest.Mock).mockReturnValue(env)
      expect(await loadPsnAdminProblems(NOW)).toHaveLength(1)
    }
    expect(prePoolStatus).not.toHaveBeenCalled()
  })

  test('pre not set up (null) adds nothing', async () => {
    ;(psnPoolEnv as jest.Mock).mockReturnValue('PRO')
    ;(prePoolStatus as jest.Mock).mockResolvedValue(null)
    expect(await loadPsnAdminProblems(NOW)).toHaveLength(1)
  })

  test('a failing pre read is logged and left out, never thrown', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    ;(psnPoolEnv as jest.Mock).mockReturnValue('PRO')
    ;(prePoolStatus as jest.Mock).mockRejectedValue(new Error('pre down'))
    expect((await loadPsnAdminProblems(NOW)).map((p) => p.label)).toEqual(['PRO-1'])
    expect(console.error).toHaveBeenCalled()
    ;(console.error as jest.Mock).mockRestore()
  })

  test('the own pool failing throws', async () => {
    ;(psnPoolEnv as jest.Mock).mockReturnValue('PRO')
    ;(psnPoolStatus as jest.Mock).mockRejectedValue(new Error('down'))
    await expect(loadPsnAdminProblems(NOW)).rejects.toThrow('down')
  })
})
