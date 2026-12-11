jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))
jest.mock('@/lib/publicUser', () => ({ hiddenGameKeys: jest.fn() }))

import { readFileSync } from 'fs'
import { queryRows } from '@/lib/queryRows'
import { loadFirsts } from './collectionFirsts'

const query = queryRows as jest.Mock
const DAY = 86400
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 1000

beforeEach(() => jest.clearAllMocks())

test('a game first day is the smallest known day of its unlocks, by game key', async () => {
  query.mockResolvedValueOnce([
    { source: 'steam', game_id: 620, unlocks: [[at('2024-05-09'), 5], [at('2024-05-02'), 9], [at('2024-06-01'), 2]] },
    { source: 'ra', game_id: 7, unlocks: [[at('2026-01-18'), 30]] },
  ])
  expect(await loadFirsts(4, false)).toEqual({ 'steam:620': '2024-05-02', 'ra:7': '2026-01-18' })
})

test('a 0 day means the platform gave no date and is never the first; a game with no known day has none', async () => {
  query.mockResolvedValueOnce([
    { source: 'psn', game_id: 1, unlocks: [[0, 40], [at('2022-06-04'), 3], [at('2022-06-10'), 8]] },
    { source: 'steam', game_id: 2, unlocks: [[0, 100]] },
    { source: 'steam', game_id: 3, unlocks: [] },
    { source: 'steam', game_id: 4, unlocks: null },
  ])
  expect(await loadFirsts(4, false)).toEqual({ 'psn:1': '2022-06-04' })
})

test('the day is the unix day as it was kept, not shifted by anyone zone', async () => {
  query.mockResolvedValueOnce([{ source: 'ra', game_id: 9, unlocks: [[at('2026-03-01') + DAY - 1, 1]] }])
  expect(await loadFirsts(4, false)).toEqual({ 'ra:9': '2026-03-01' })
})

test('only the player own games with every achievement, hidden ones out, and Xbox only when allowed', async () => {
  query.mockResolvedValue([])
  await loadFirsts(4, false)
  const [sql, params] = query.mock.calls[0]
  expect(params).toEqual([4])
  expect(sql).toContain('g.user_id = $1')
  expect(sql).toContain('g.earned >= g.total')
  expect(sql).toContain('NOT EXISTS (SELECT 1 FROM hidden_games h')
  expect(sql).toContain("g.source <> 'xbox'")
  await loadFirsts(4, true)
  expect(query.mock.calls[1][0]).not.toContain("<> 'xbox'")
})

test('every column it reads is in migration 040', () => {
  const sql = readFileSync('migrations/040_vault_points.sql', 'utf8')
  for (const column of ['user_id', 'source', 'game_id', 'total', 'earned', 'unlocks']) expect(sql).toMatch(new RegExp(`\\b${column}\\b`))
})
