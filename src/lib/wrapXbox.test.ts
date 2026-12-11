jest.mock('@/lib/xboxClient', () => ({ xboxRecentAchievements: jest.fn(), xboxLibrary: jest.fn(async () => []), xboxLanguage: jest.fn((lang: string) => `${lang}-X`) }))

import { xboxLibrary, xboxRecentAchievements } from '@/lib/xboxClient'
import { visibleUnlocks } from '@/utils/wrapUnlocks'
import { readXbox } from './wrapXbox'

test('reads the year through the cached reader and turns it into unlocks; it has no finished games', async () => {
  ;(xboxRecentAchievements as jest.Mock).mockResolvedValue([
    { earnedAt: '2026-03-05T18:22:10.000Z', gameId: 9, gameTitle: 'Halo', gameIconUrl: 'https://x/g.png', achievementId: 'a1', name: 'Finish', iconUrl: 'https://x/a.png' },
  ])
  const read = await readXbox('4', 'xuid', 'en')
  expect(xboxRecentAchievements).toHaveBeenCalledWith('xuid', 'year', 366, '4', 'en-X')
  expect(read.completed).toEqual([])
  expect(read.unlocks).toEqual([expect.objectContaining({ source: 'xbox', gameId: 9, key: 'a1', title: 'Finish', t: Date.parse('2026-03-05T18:22:10Z') / 1000 })])
})

test('a failing read is thrown, so Xbox is left out', async () => {
  ;(xboxRecentAchievements as jest.Mock).mockRejectedValue(new Error('quota'))
  await expect(readXbox('4', 'xuid', 'en')).rejects.toThrow('quota')
})

test('each unlock takes its game consoles from the library, so an unticked console leaves it out', async () => {
  ;(xboxRecentAchievements as jest.Mock).mockResolvedValue([
    { earnedAt: '2026-11-21T18:00:00.000Z', gameId: 1, gameTitle: 'Assassin’s Creed Shadows', gameIconUrl: null, achievementId: 'r', name: 'The Ronin', iconUrl: null },
    { earnedAt: '2026-10-02T18:00:00.000Z', gameId: 2, gameTitle: 'Halo 3', gameIconUrl: null, achievementId: 'h', name: 'Finish', iconUrl: null },
  ])
  ;(xboxLibrary as jest.Mock).mockResolvedValue([{ id: 1, consoleName: 'Xbox Series · PC' }, { id: 2, consoleName: 'Xbox 360' }])
  const read = await readXbox('4', 'xuid', 'en')
  expect(read.unlocks.map((u) => u.console)).toEqual(['Xbox Series · PC', 'Xbox 360'])
  const window = { from: 0, cut: Date.parse('2027-01-01T00:00:00Z') / 1000 }
  const kept = visibleUnlocks(read.unlocks, window, new Set(), new Set(['Xbox Series', 'Xbox One', 'PC']))
  expect(kept.map((u) => u.title)).toEqual(['Finish'])
})
