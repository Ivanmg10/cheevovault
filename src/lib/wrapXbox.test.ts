jest.mock('@/lib/xboxClient', () => ({ xboxRecentAchievements: jest.fn(), xboxLanguage: jest.fn((lang: string) => `${lang}-X`) }))

import { xboxRecentAchievements } from '@/lib/xboxClient'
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
