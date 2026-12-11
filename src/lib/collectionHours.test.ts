jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))
jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn() } }))

import { readFileSync } from 'fs'
import { queryRows } from '@/lib/queryRows'
import { loadCollectionHours } from './collectionHours'

const query = queryRows as jest.Mock

beforeEach(() => jest.clearAllMocks())

test('groups the rows by platform and game, the oldest day first, as the table keeps them', async () => {
  query.mockResolvedValue([
    { source: 'ra', game_key: '5', day: '2026-11-22', minutes: 60 },
    { source: 'steam', game_key: '620', day: '2026-11-21', minutes: 600 },
    { source: 'steam', game_key: '620', day: '2026-11-25', minutes: 780 },
    { source: 'psn', game_key: 'CUSA04893_00', day: '2026-11-21', minutes: 300 },
  ])
  expect(await loadCollectionHours(4)).toEqual({
    'ra:5': [['2026-11-22', 60]],
    'steam:620': [['2026-11-21', 600], ['2026-11-25', 780]],
    'psn:CUSA04893_00': [['2026-11-21', 300]],
  })
})

test('a person with no rows kept has none', async () => {
  query.mockResolvedValue([])
  expect(await loadCollectionHours(4)).toEqual({})
})

test('it reads only the player own rows, leaves hidden and unfinished games out (PlayStation titles cannot be tied to a game here) and is ordered', async () => {
  query.mockResolvedValue([])
  await loadCollectionHours(4)
  const [sql, params] = query.mock.calls[0]
  expect(params).toEqual([4])
  expect(sql).toContain('p.user_id = $1')
  expect(sql).toContain('hidden_games')
  expect(sql).toContain('g.earned >= g.total')
  expect(sql).toContain("p.source = 'psn'")
  expect(sql).toContain('ORDER BY p.source, p.game_key, p.day')
})

test('every column it reads is in the migrations that make them', () => {
  const days = readFileSync('migrations/050_playtime_days.sql', 'utf8')
  for (const column of ['user_id', 'source', 'game_key', 'day', 'minutes']) expect(days).toMatch(new RegExp(`\\b${column}\\b`))
  const scored = readFileSync('migrations/040_vault_points.sql', 'utf8')
  for (const column of ['user_id', 'source', 'game_id', 'earned', 'total']) expect(scored).toMatch(new RegExp(`\\b${column}\\b`))
})
