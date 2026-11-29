jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn() } }))

import pool from '@/lib/db'
import { loadBestPeriods } from './bestPeriods'

const query = pool.query as jest.Mock

function answer(periods: unknown[], days: unknown[]) {
  query.mockImplementation(async (sql: string) => ({ rows: sql.includes('FROM score_periods') ? periods : days }))
}

beforeEach(() => jest.clearAllMocks())

test('shapes the best day, week and month per source', async () => {
  answer(
    [
      { source: 'ra', kind: 'w', start: '2026-10-12', points: 880 },
      { source: 'ra', kind: 'm', start: '2026-09-01', points: 2100 },
      { source: 'steam', kind: 'm', start: '2026-10-01', points: 90 },
    ],
    [
      { source: 'ra', start: '2026-10-14', points: 400 },
      { source: 'steam', start: '2026-10-03', points: 60 },
    ],
  )
  expect(await loadBestPeriods(4, false)).toEqual({
    ra: { day: { start: '2026-10-14', points: 400 }, week: { start: '2026-10-12', points: 880 }, month: { start: '2026-09-01', points: 2100 } },
    steam: { day: { start: '2026-10-03', points: 60 }, week: null, month: { start: '2026-10-01', points: 90 } },
  })
})

test('a source with nothing scored is absent', async () => {
  answer([], [])
  expect(await loadBestPeriods(4, true)).toEqual({})
})

test('both reads carry the same gates as the rankings and the xbox flag', async () => {
  answer([], [])
  await loadBestPeriods(4, false)
  expect(query).toHaveBeenCalledTimes(2)
  for (const [sql, params] of query.mock.calls) {
    expect(sql).toContain('psn_verified_at')
    expect(params).toEqual([4, false])
  }
  const days = query.mock.calls.map(([sql]) => sql as string).find((sql) => sql.includes('stack_factor'))!
  expect(days).toContain("flag IS DISTINCT FROM 'suspect'")
  expect(days).toContain('hidden')
  const periods = query.mock.calls.map(([sql]) => sql as string).find((sql) => sql.includes('FROM score_periods'))!
  expect(periods).toContain('points > 0')
})
