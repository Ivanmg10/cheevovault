jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn() } }))

import pool from '@/lib/db'
import { loadBestPeriods, recentStarts } from './bestPeriods'

const query = pool.query as jest.Mock
const NOW = Date.parse('2026-12-10T12:00:00Z') // a Thursday

function answer(periods: unknown[], days: unknown[], recentPeriods: unknown[] = [], recentDays: unknown[] = []) {
  query.mockImplementation(async (sql: string) => {
    const recent = !sql.includes('DISTINCT ON')
    const rows = sql.includes('FROM score_periods') ? (recent ? recentPeriods : periods) : recent ? recentDays : days
    return { rows }
  })
}

const zeros = (n: number) => Array(n).fill(0)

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
  const recent = { day: zeros(30), week: zeros(16), month: zeros(12) }
  expect(await loadBestPeriods(4, false, NOW)).toEqual({
    ra: { day: { start: '2026-10-14', points: 400 }, week: { start: '2026-10-12', points: 880 }, month: { start: '2026-09-01', points: 2100 }, recent },
    steam: { day: { start: '2026-10-03', points: 60 }, week: null, month: { start: '2026-10-01', points: 90 }, recent },
  })
})

test('a source with nothing scored is absent', async () => {
  answer([], [])
  expect(await loadBestPeriods(4, true)).toEqual({})
})

test('both reads carry the same gates as the rankings and the xbox flag', async () => {
  answer([], [])
  await loadBestPeriods(4, false, NOW)
  expect(query).toHaveBeenCalledTimes(4)
  for (const [sql, params] of query.mock.calls) {
    expect(sql).toContain('psn_verified_at')
    expect(params.slice(0, 2)).toEqual([4, false])
  }
  const sqls = query.mock.calls.map(([sql]) => sql as string)
  for (const days of sqls.filter((sql) => sql.includes('stack_factor'))) {
    expect(days).toContain("flag IS DISTINCT FROM 'suspect'")
    expect(days).toContain('hidden')
  }
  for (const periods of sqls.filter((sql) => sql.includes('FROM score_periods'))) expect(periods).toContain('points > 0')
})

test('the recent periods fill their place in the series, the current one last', async () => {
  answer(
    [{ source: 'ra', kind: 'w', start: '2026-12-07', points: 50 }],
    [{ source: 'ra', start: '2026-12-10', points: 20 }],
    [
      { source: 'ra', kind: 'w', start: '2026-12-07', points: 50 },
      { source: 'ra', kind: 'm', start: '2026-01-01', points: 7 },
      { source: 'ra', kind: 'm', start: '2025-12-01', points: 99 },
    ],
    [
      { source: 'ra', start: '2026-12-10', points: 20 },
      { source: 'ra', start: '2026-11-11', points: 3 },
    ],
  )
  const { recent } = (await loadBestPeriods(4, false, NOW)).ra!
  expect(recent.day[29]).toBe(20)
  expect(recent.day[0]).toBe(3)
  expect(recent.week[15]).toBe(50)
  expect(recent.month[0]).toBe(7)
  expect(recent.month.reduce((a, b) => a + b)).toBe(7)
  const [, , periods, days] = query.mock.calls
  expect(periods[1]).toEqual([4, false, '2026-08-24', '2026-01-01'])
  expect(days[1]).toEqual([4, false, Date.parse('2026-11-11T00:00:00Z') / 1000])
})

test('recentStarts counts back by UTC days, Monday weeks and months', () => {
  expect(recentStarts('day', NOW).slice(-2)).toEqual(['2026-12-09', '2026-12-10'])
  expect(recentStarts('day', NOW)).toHaveLength(30)
  expect(recentStarts('week', NOW).slice(-2)).toEqual(['2026-11-30', '2026-12-07'])
  expect(recentStarts('week', Date.parse('2026-12-07T00:00:00Z')).at(-1)).toBe('2026-12-07')
  expect(recentStarts('month', NOW)[0]).toBe('2026-01-01')
  expect(recentStarts('month', NOW).at(-1)).toBe('2026-12-01')
})
