jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))
jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn() } }))

import { readFileSync } from 'fs'
import { queryRows } from '@/lib/queryRows'
import { loadCollectionFacts } from './collectionFacts'

const query = queryRows as jest.Mock

beforeEach(() => jest.clearAllMocks())

/** The four reads in order: PSN trophies, scored rarities, kept release years, the groups' years. */
const answer = (trophies: unknown[], scored: unknown[], kept: unknown[], grouped: unknown[]) =>
  query.mockResolvedValueOnce(trophies).mockResolvedValueOnce(scored).mockResolvedValueOnce(kept).mockResolvedValueOnce(grouped)

test('a PlayStation game shows its platinum share, else its rarest earned trophy, and ranks by the hardness the score kept', async () => {
  answer(
    [{ game_id: 11, platinum: 1.6, rarest: 0.9 }, { game_id: 12, platinum: null, rarest: 7.5 }, { game_id: 13, platinum: null, rarest: null }],
    [{ source: 'psn', game_id: '11', rarest: 0.9, hardness: 1.8 }, { source: 'psn', game_id: '12', rarest: 7.5, hardness: 0.6 }, { source: 'psn', game_id: '13', rarest: 3, hardness: 0.9 }],
    [],
    [],
  )
  expect((await loadCollectionFacts(4, 'acc')).hardest).toEqual({
    'psn:11': { rarity: 1.6, platinum: true, hardness: 1.8 },
    'psn:12': { rarity: 7.5, platinum: false, hardness: 0.6 },
    'psn:13': { rarity: 3, platinum: false, hardness: 0.9 },
  })
})

test('every platform brings its rarest share and its hardness from the score refresh', async () => {
  answer(
    [],
    [
      { source: 'steam', game_id: '620', rarest: 2.4, hardness: 1.2 },
      { source: 'ra', game_id: '5', rarest: 0.7, hardness: 2.1 },
      { source: 'xbox', game_id: '3', rarest: 30, hardness: 0.3 },
    ],
    [],
    [],
  )
  expect((await loadCollectionFacts(4, 'acc')).hardest).toEqual({
    'steam:620': { rarity: 2.4, platinum: false, hardness: 1.2 },
    'ra:5': { rarity: 0.7, platinum: false, hardness: 2.1 },
    'xbox:3': { rarity: 30, platinum: false, hardness: 0.3 },
  })
})

test('a PlayStation game with trophies but no hardness yet is not ranked, and the scored query asks for a hardness above zero', async () => {
  answer([{ game_id: 11, platinum: 1.6, rarest: 0.9 }], [], [], [])
  expect((await loadCollectionFacts(4, 'acc')).hardest).toEqual({})
  expect(query.mock.calls[1][0]).toContain('g.hardness > 0')
  expect(query.mock.calls[1][0]).toContain('g.rarest > 0')
})

test('a release year comes from game_release first, then from the years a group looked up', async () => {
  answer([], [], [{ source: 'ra', game_id: '5', year: 1998 }], [{ source: 'ra', game_id: 5, year: 1999 }, { source: 'steam', game_id: 620, year: 2011 }])
  expect((await loadCollectionFacts(4, 'acc')).years).toEqual({ 'ra:5': 1998, 'steam:620': 2011 })
})

test('it reads only the player own rows, leaves hidden games out and never asks a platform', async () => {
  query.mockResolvedValue([])
  await loadCollectionFacts(4, 'acc')
  expect(query.mock.calls[0][1]).toEqual(['acc'])
  expect(query.mock.calls[0][0]).toContain('e.account_id = $1')
  for (const i of [1, 2, 3]) {
    expect(query.mock.calls[i][1]).toEqual([4])
    expect(query.mock.calls[i][0]).toContain('user_id = $1')
  }
  expect(query.mock.calls[1][0]).toContain('hidden_games')
  expect(query.mock.calls[2][0]).toContain('hidden_games')
})

test('without a PlayStation account it does not ask for trophies', async () => {
  query.mockResolvedValue([])
  await loadCollectionFacts(4, null)
  expect(query).toHaveBeenCalledTimes(3)
})

test('every column it reads is in the migrations that make them', () => {
  const psn = readFileSync('migrations/048_psn_snapshots.sql', 'utf8')
  for (const column of ['account_id', 'title_id', 'trophy_id', 'rarity', 'type', 'game']) expect(psn).toMatch(new RegExp(`\\b${column}\\b`))
  expect(readFileSync('migrations/023_group_item_release_year.sql', 'utf8')).toMatch(/release_year/)
  const groups = readFileSync('migrations/003_rename_and_groups.sql', 'utf8')
  for (const column of ['user_id', 'group_id', 'game_id']) expect(groups).toMatch(new RegExp(`\\b${column}\\b`))
  const scored = readFileSync('migrations/040_vault_points.sql', 'utf8')
  for (const column of ['user_id', 'source', 'game_id', 'earned', 'total']) expect(scored).toMatch(new RegExp(`\\b${column}\\b`))
  const facts = readFileSync('migrations/053_collection_facts.sql', 'utf8')
  for (const column of ['rarest', 'game_release', 'year', 'checked_at']) expect(facts).toMatch(new RegExp(`\\b${column}\\b`))
  expect(readFileSync('migrations/054_collection_hardness.sql', 'utf8')).toMatch(/ADD COLUMN IF NOT EXISTS hardness REAL/)
})
