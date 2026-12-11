import { OWNER, wrapSnapshot } from '@/test-utils/wrapFixtures'
import { buildWrapView } from './wrapView'

describe('the owner\'s year', () => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')

  test('platforms by size, the biggest first', () => {
    expect(view.platforms).toEqual(['ra', 'psn', 'steam'])
    expect(view.year.total).toBe(OWNER.total)
  })

  test('the game of the year by achievements, with its span and the ones after it', () => {
    expect(view.byAchievements!.game).toMatchObject({ source: 'ra', id: 1 })
    expect(view.byAchievements!.span!.days).toBeGreaterThan(0)
    expect(view.byAchievements!.next).toHaveLength(4)
  })

  test('the game of the year by hours, and since when the hours are counted', () => {
    expect(view.byHours!.game).toMatchObject({ source: 'psn', id: 201 })
    expect(view.byHours!.since).toBe('2026-11-21')
  })

  test('finished in order of date, RA\'s most achievements, and "most played" only where three games have hours', () => {
    expect(view.finished.map((f) => f.at)).toEqual([...view.finished.map((f) => f.at)].sort())
    expect(view.raTop.map((r) => r.game.source)).toEqual(Array(8).fill('ra'))
    expect(Object.keys(view.played).sort()).toEqual(['psn', 'steam'])
  })

  test('comparisons in the order the page tells them, the archetype and a cover wall of ten', () => {
    expect(view.comparisons.map(([f]) => f)).toEqual(['achievements', 'streak', 'completed'])
    expect(['collector', 'retro']).toContain(view.archetype)
    expect(view.wall).toHaveLength(10)
  })
})

describe('a player with little', () => {
  test('a Steam-only player has no RA or PSN lists, and no comparisons when the snapshot has none', () => {
    const view = buildWrapView(
      wrapSnapshot({
        platforms: ['steam'],
        unlocks: wrapSnapshot().unlocks.filter((u) => u[1] === 'steam'),
        games: wrapSnapshot().games.filter((g) => g.source === 'steam'),
        completed: [],
        comparisons: {},
      }),
      'UTC',
    )
    expect(view.platforms).toEqual(['steam'])
    expect(view.raTop).toEqual([])
    expect(view.played.psn).toBeUndefined()
    expect(view.comparisons).toEqual([])
    expect(view.finished).toEqual([])
  })

  test('a player with no unlocks and no games has nothing to rank', () => {
    const view = buildWrapView(wrapSnapshot({ unlocks: [], games: [], completed: [], rarest: [], platforms: [], gamesPlayed: 0 }), 'UTC')
    expect(view).toMatchObject({ platforms: [], byAchievements: null, byHours: null, raTop: [], wall: [], archetype: 'steady' })
  })
})
