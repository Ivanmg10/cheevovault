jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))

import { readFileSync } from 'fs'
import { queryRows } from '@/lib/queryRows'
import { loadCollectionFacts } from './collectionFacts'

const query = queryRows as jest.Mock

beforeEach(() => jest.clearAllMocks())

test('a PlayStation game takes its platinum rarity, else its rarest earned trophy, and the groups give release years', async () => {
  query
    .mockResolvedValueOnce([
      { game_id: 11, platinum: 1.6, rarest: 0.9 },
      { game_id: 12, platinum: null, rarest: 7.5 },
      { game_id: 13, platinum: null, rarest: null },
    ])
    .mockResolvedValueOnce([{ source: 'ra', game_id: 5, year: 1998 }, { source: 'steam', game_id: 620, year: 2011 }])
  expect(await loadCollectionFacts(4, 'acc')).toEqual({
    hardest: { 'psn:11': { rarity: 1.6, platinum: true }, 'psn:12': { rarity: 7.5, platinum: false } },
    years: { 'ra:5': 1998, 'steam:620': 2011 },
  })
})

test('it reads only the player own rows: the linked account and the player groups', async () => {
  query.mockResolvedValue([])
  await loadCollectionFacts(4, 'acc')
  expect(query.mock.calls[0][1]).toEqual(['acc'])
  expect(query.mock.calls[0][0]).toContain('e.account_id = $1')
  expect(query.mock.calls[1][1]).toEqual([4])
  expect(query.mock.calls[1][0]).toContain('g.user_id = $1')
})

test('without a PlayStation account it does not ask for trophies', async () => {
  query.mockResolvedValue([])
  await loadCollectionFacts(4, null)
  expect(query).toHaveBeenCalledTimes(1)
})

test('every column it reads is in the migrations that make them', () => {
  const psn = readFileSync('migrations/048_psn_snapshots.sql', 'utf8')
  for (const column of ['account_id', 'title_id', 'trophy_id', 'rarity', 'type', 'game']) expect(psn).toMatch(new RegExp(`\\b${column}\\b`))
  expect(readFileSync('migrations/023_group_item_release_year.sql', 'utf8')).toMatch(/release_year/)
  const groups = readFileSync('migrations/003_rename_and_groups.sql', 'utf8')
  for (const column of ['user_id', 'group_id', 'game_id']) expect(groups).toMatch(new RegExp(`\\b${column}\\b`))
})
