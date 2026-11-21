jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))
jest.mock('@/lib/playtimeDays', () => ({ loadPlaytimeRows: jest.fn() }))
jest.mock('@/lib/publicUser', () => ({ hiddenGameKeys: jest.fn() }))

import { queryRows } from '@/lib/queryRows'
import { loadPlaytimeRows } from '@/lib/playtimeDays'
import { hiddenGameKeys } from '@/lib/publicUser'
import { loadHidden, loadHours, loadPeriods, loadScore, loadWrapUser, psnMinutes, type WrapUser } from './wrapInputs'

const query = queryRows as jest.Mock
const CUT = Date.parse('2026-12-24T10:00:00Z') / 1000

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('the user is read with the admin flag as a plain boolean and the PSN verification as one', async () => {
  query.mockResolvedValueOnce([{ id: 4, admin: null, psnVerified: true }])
  expect(await loadWrapUser(4, 2026)).toMatchObject({ id: 4, admin: false, psnVerified: true })
  query.mockResolvedValueOnce([])
  expect(await loadWrapUser(5, 2026)).toBeNull()
})

test('the first wrap is told by earlier snapshots: the users table keeps no sign-up date', async () => {
  query.mockResolvedValueOnce([{ id: 4, admin: false, psnVerified: false, firstWrap: true }])
  expect(await loadWrapUser(4, 2026)).toMatchObject({ firstWrap: true })
  const [sql, args] = query.mock.calls[0]
  expect(sql).not.toMatch(/created_at/)
  expect(sql).toMatch(/wrap_snapshots w WHERE w.user_id = users.id AND w.year < \$2/)
  expect(args).toEqual([4, 2026])
})

test('the hidden games and the unticked consoles come from the hidden list and the synced preferences', async () => {
  ;(hiddenGameKeys as jest.Mock).mockResolvedValue(['ra:5'])
  const user = { id: 4, preferences: { 'hidden-consoles:ra': '["SNES"]' } } as unknown as WrapUser
  const hidden = await loadHidden(user)
  expect(hidden.games.has('ra:5')).toBe(true)
  expect([...(hidden.consoles.ra ?? [])]).toEqual(['SNES'])
  expect(hidden.consoles.psn?.size).toBe(0)
})

test('the score tells which games are known, which were played before the year and Steam\'s names', async () => {
  const from = 1000
  query.mockResolvedValueOnce([
    { source: 'steam', game_id: 620, title: 'Portal 2', total: 50, completed: true, unlocks: [[500, 1]] },
    { source: 'ra', game_id: 7, title: 'Zelda', total: 40, completed: false, unlocks: [[2000, 1]] },
    { source: 'ra', game_id: 8, title: 'Mario', total: 40, completed: false, unlocks: null },
  ])
  const score = await loadScore(4, from)
  expect(query.mock.calls[0][0]).toContain('NOT EXISTS (SELECT 1 FROM hidden_games h')
  expect(score.steam).toEqual([{ id: 620, title: 'Portal 2', total: 50, completed: true }])
  expect([...score.known].sort()).toEqual(['ra:7', 'ra:8', 'steam:620'])
  expect([...score.before]).toEqual(['steam:620'])
})

describe('hours', () => {
  const steamRows = [{ gameKey: '620', day: '2026-11-21', minutes: 100 }, { gameKey: '620', day: '2026-12-01', minutes: 160 }]
  const psnRows = [{ gameKey: 'CUSA1_00', day: '2026-11-22', minutes: 30 }, { gameKey: 'CUSA1_00', day: '2026-12-02', minutes: 90 }]

  test('minutes in the year from the first row, and the day of the first row kept', async () => {
    ;(loadPlaytimeRows as jest.Mock).mockImplementation(async (_u: number, source: string) => (source === 'steam' ? steamRows : psnRows))
    const hours = await loadHours(4, 2026, CUT)
    expect(loadPlaytimeRows).toHaveBeenCalledWith(4, 'steam', '2026-12-24')
    expect(hours.minutes.get('620')).toBe(60)
    expect(hours.since).toBe('2026-11-21')
    expect(psnMinutes(hours, 2026, '2026-12-24', new Map([['psn:1', ['CUSA1_00', 'CUSA2_00']], ['psn:2', ['NONE']]]))).toEqual(new Map([['psn:1', 60]]))
  })

  test('a table that cannot be read leaves the wrap without hours, never without a wrap', async () => {
    ;(loadPlaytimeRows as jest.Mock).mockRejectedValue(new Error('no table'))
    expect(await loadHours(4, 2026, CUT)).toMatchObject({ since: null, minutes: new Map() })
  })

  test('nobody with hours has no first day', async () => {
    ;(loadPlaytimeRows as jest.Mock).mockResolvedValue([])
    expect((await loadHours(4, 2026, CUT)).since).toBeNull()
  })
})

test('the year\'s Vault Points are read through the PSN gate, and Xbox only for an admin', async () => {
  query.mockResolvedValue([])
  await loadPeriods(4, 2026, false)
  const [sql, params] = query.mock.calls[0]
  expect(sql).toContain("kind = 'm'")
  expect(sql).toContain("(source <> 'psn' OR EXISTS (SELECT 1 FROM users pv WHERE pv.id = user_id AND pv.psn_verified_at IS NOT NULL))")
  expect(sql).toContain("source <> 'xbox' OR $4")
  expect(params).toEqual([4, '2026-01-01', '2027-01-01', false])
})
