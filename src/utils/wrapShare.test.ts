import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { availablePicks, blocksOf, DEFAULT_PICKS, fitCovers, MAX_BLOCKS, parsePicks, shareFileName, shareImageUrl, startingPicks, togglePick, withoutXbox } from './wrapShare'
import { buildWrapView } from './wrapView'

describe('parsePicks', () => {
  test('keeps the known picks once each, in the image\'s own order', () => {
    expect(parsePicks('name,streak,achievements,achievements')).toEqual(['achievements', 'streak', 'name'])
  })

  test('drops what is not in the closed list, and falls back to the defaults when nothing is left', () => {
    expect(parsePicks('game,<script>,__proto__,ids')).toEqual(['game'])
    expect(parsePicks('nope,ids')).toEqual([...DEFAULT_PICKS])
    expect(parsePicks('')).toEqual([...DEFAULT_PICKS])
    expect(parsePicks(null)).toEqual([...DEFAULT_PICKS])
    expect(parsePicks(undefined)).toEqual([...DEFAULT_PICKS])
  })

  test('holds the image to four blocks; the name is not one', () => {
    const picks = parsePicks('achievements,game,finished,streak,rarest,platforms,ra,name')
    expect(blocksOf(picks)).toHaveLength(MAX_BLOCKS)
    expect(picks).toEqual(['achievements', 'game', 'finished', 'streak', 'name'])
  })
})

describe('what the wrap offers', () => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')

  test('every block with data, and the name', () => {
    expect(availablePicks(view)).toEqual(['achievements', 'game', 'finished', 'streak', 'rarest', 'platforms', 'ra', 'psn', 'steam', 'archetype', 'name'])
  })

  test('a Steam-only player has no platform split and no RA or PlayStation block', () => {
    const only = buildWrapView(wrapSnapshot({ ra: undefined, psn: undefined, platforms: ['steam'], unlocks: wrapSnapshot().unlocks.filter((u) => u[1] === 'steam') }), 'UTC')
    const picks = availablePicks(only)
    expect(picks).not.toContain('platforms')
    expect(picks).not.toContain('ra')
    expect(picks).not.toContain('psn')
    expect(picks).toContain('steam')
  })

  test('the starting picks are the defaults the wrap has data for', () => {
    expect(startingPicks(availablePicks(view))).toEqual([...DEFAULT_PICKS])
    expect(startingPicks(['achievements', 'name'])).toEqual(['achievements', 'name'])
  })
})

describe('togglePick', () => {
  test('ticks and unticks, keeping the image\'s order', () => {
    expect(togglePick(['achievements', 'name'], 'game', true)).toEqual(['achievements', 'game', 'name'])
    expect(togglePick(['achievements', 'game'], 'game', false)).toEqual(['achievements'])
  })

  test('refuses a fifth block, but the name always fits', () => {
    const four = ['achievements', 'game', 'finished', 'streak'] as const
    expect(togglePick(four, 'rarest', true)).toEqual([...four])
    expect(togglePick(four, 'name', true)).toEqual([...four, 'name'])
  })

  test('never empties the image', () => {
    expect(togglePick(['streak'], 'streak', false)).toEqual(['streak'])
  })
})

test('the image\'s address carries the picks, the zone and the language', () => {
  expect(shareImageUrl(2026, ['achievements', 'name'], 'Europe/Madrid', 'es')).toBe('/api/wrap/2026/image?picks=achievements%2Cname&tz=Europe%2FMadrid&lang=es')
  expect(shareFileName(2026)).toBe('cheevovault-2026.png')
})

describe('fitCovers', () => {
  const covers = [0.75, 0.75, 1, 2, 0.5].map((ratio) => ({ ratio }))

  test('takes the covers that fit, in order, at their own widths', () => {
    // 100 high: 75 + 8 + 75 + 8 + 100 = 266; the 200-wide one would make 474, the last 532.
    expect(fitCovers(covers, 100, 300, 8)).toHaveLength(3)
    expect(fitCovers(covers, 100, 500, 8)).toHaveLength(4)
    expect(fitCovers(covers, 100, 600, 8)).toHaveLength(5)
  })

  test('never fewer than one, even when it is wider than the row', () => {
    expect(fitCovers([{ ratio: 3 }], 100, 200, 8)).toHaveLength(1)
    expect(fitCovers([], 100, 200, 8)).toEqual([])
  })
})

test('the image never carries Xbox, which is shown to nobody but admins', () => {
  const s = wrapSnapshot()
  const x = { ...s, platforms: [...s.platforms, 'xbox' as const], unlocks: [...s.unlocks, [s.unlocks[0][0], 'xbox', 9, 'a'] as typeof s.unlocks[number]], games: [...s.games, { ...s.games[0], source: 'xbox' as const, id: 9 }], gamesPlayed: s.gamesPlayed + 1 }
  const out = withoutXbox(x)
  expect(out.platforms).not.toContain('xbox')
  expect(out.unlocks.some((u) => u[1] === 'xbox')).toBe(false)
  expect(out.games.some((g) => g.source === 'xbox')).toBe(false)
  expect(out.gamesPlayed).toBe(s.gamesPlayed)
  expect(withoutXbox(s)).toBe(s)
})
