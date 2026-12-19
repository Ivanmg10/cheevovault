jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn() } }))

import pool from '@/lib/db'
import { loadBestPeriods } from './bestPeriods'

const query = pool.query as jest.Mock
const NOW = Date.parse('2026-12-10T12:00:00Z') // a Thursday

function answer(periods: unknown[], days: unknown[]) {
  query.mockImplementation(async (sql: string) => ({ rows: sql.includes('FROM score_periods') ? periods : days }))
}

beforeEach(() => jest.clearAllMocks())

test('the best day, week and month of every platform added up, the most recent on a tie', async () => {
  answer(
    [
      { kind: 'week', start: '2026-10-12', points: 880 },
      { kind: 'week', start: '2026-11-02', points: 880 },
      { kind: 'month', start: '2026-09-01', points: 2100 },
      { kind: 'month', start: '2026-10-01', points: 90 },
    ],
    [
      { kind: 'day', start: '2026-10-14', points: 400 },
      { kind: 'day', start: '2026-10-03', points: 60 },
    ],
  )
  const best = await loadBestPeriods(4, false, NOW)
  expect(best.day).toEqual({ start: '2026-10-14', points: 400 })
  expect(best.week).toEqual({ start: '2026-11-02', points: 880 })
  expect(best.month).toEqual({ start: '2026-09-01', points: 2100 })
})

test('nothing scored: every kind null, the series all zeros', async () => {
  answer([], [])
  expect(await loadBestPeriods(4, true, NOW)).toEqual({
    day: null,
    week: null,
    month: null,
    recent: { day: Array(30).fill(0), week: Array(16).fill(0), month: Array(12).fill(0) },
  })
})

test('the recent periods fill their place in the series, the current one last', async () => {
  answer(
    [
      { kind: 'week', start: '2026-12-07', points: 50 },
      { kind: 'month', start: '2026-01-01', points: 7 },
      { kind: 'month', start: '2025-12-01', points: 99 },
    ],
    [
      { kind: 'day', start: '2026-12-10', points: 20 },
      { kind: 'day', start: '2026-11-11', points: 3 },
    ],
  )
  const { recent } = await loadBestPeriods(4, false, NOW)
  expect(recent.day[29]).toBe(20)
  expect(recent.day[0]).toBe(3)
  expect(recent.week[15]).toBe(50)
  expect(recent.month[0]).toBe(7)
  expect(recent.month.reduce((a, b) => a + b)).toBe(7)
})

test('both reads add the platforms up and carry the same gates as the rankings and the xbox flag', async () => {
  answer([], [])
  await loadBestPeriods(4, false, NOW)
  expect(query).toHaveBeenCalledTimes(2)
  for (const [sql, params] of query.mock.calls) {
    expect(sql).toContain('psn_verified_at')
    expect(sql).toContain('SUM(')
    expect(sql).not.toContain('stack_')
    expect(params).toEqual([4, false])
  }
  const sqls = query.mock.calls.map(([sql]) => sql as string)
  const days = sqls.find((sql) => sql.includes('jsonb_array_elements'))!
  expect(days).toContain("flag IS DISTINCT FROM 'suspect'")
  expect(days).toContain('hidden')
  expect(sqls.find((sql) => sql.includes('FROM score_periods'))).toContain('points > 0')
})
