import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import type { WrapSnapshot } from '@/types/wrap'
import { buildWrapView } from '@/utils/wrapView'
import { crossesCurtain, storyActs, storyScreens } from './wrapStory'

const ids = (snapshot: WrapSnapshot) => storyScreens(buildWrapView(snapshot, 'UTC')).map((s) => s.key)

test('the owner year is every screen, in the page order, a chapter per platform in the order of its volume', () => {
  expect(ids(wrapSnapshot())).toEqual([
    'intro', 'total', 'split', 'goty-achievements', 'goty-hours', 'finished',
    'months', 'streak', 'hours', 'ends', 'rarest',
    'chapter:ra', 'platform-finished:ra', 'ra-top:ra', 'ra-modes:ra', 'ra-valuable:ra', 'ra-ratio:ra', 'ra-consoles:ra',
    'chapter:psn', 'platform-finished:psn', 'played:psn', 'psn-grades:psn', 'psn-consoles:psn',
    'chapter:steam', 'platform-finished:steam', 'played:steam', 'steam-figures:steam', 'steam-rare:steam',
    'place', 'points', 'archetype', 'end',
  ])
})

test('keys are unique, so a screen can be told from another that repeats its block', () => {
  const keys = ids(wrapSnapshot())
  expect(new Set(keys).size).toBe(keys.length)
})

test('a Steam-only year leaves out what it has no data for: no split, no finished, no comparisons, no points', () => {
  const full = wrapSnapshot()
  const keys = ids(
    wrapSnapshot({
      platforms: ['steam'],
      unlocks: full.unlocks.filter((u) => u[1] === 'steam'),
      games: full.games.filter((g) => g.source === 'steam'),
      completed: [],
      ra: undefined,
      psn: undefined,
      comparisons: {},
      rarest: [],
      points: { total: 0, bySource: {}, months: Array(12).fill(0) },
    }),
  )
  for (const gone of ['split', 'finished', 'place', 'points', 'rarest']) expect(keys).not.toContain(gone)
  expect(keys.filter((k) => k.startsWith('chapter'))).toEqual(['chapter:steam'])
  expect(keys[0]).toBe('intro')
  expect(keys.at(-1)).toBe('end')
})

test('a player with no unlocks still gets an intro, a total, the archetype and an end, never an empty screen', () => {
  const keys = ids(wrapSnapshot({ unlocks: [], games: [], completed: [], rarest: [], platforms: [], gamesPlayed: 0, gamesNew: 0, comparisons: {}, ra: undefined, psn: undefined, steam: undefined, points: { total: 0, bySource: {}, months: [] } }))
  expect(keys).toEqual(['intro', 'total', 'archetype', 'end'])
})

test('Xbox has a chapter only when the snapshot carries it', () => {
  const full = wrapSnapshot()
  const xbox: WrapSnapshot['unlocks'] = Array.from({ length: 40 }, (_, i) => [Date.UTC(2026, 5, 1 + (i % 20), 12) / 1000, 'xbox', 900, `x${i}`])
  const keys = ids(wrapSnapshot({ xbox: { unlocks: 40, games: 3 }, platforms: ['ra', 'psn', 'steam', 'xbox'], unlocks: [...full.unlocks, ...xbox] }))
  expect(keys).toEqual(expect.arrayContaining(['chapter:xbox', 'xbox:xbox']))
  expect(ids(full)).not.toContain('chapter:xbox')
})

test('the chapters say their place among the platforms', () => {
  const chapters = storyScreens(buildWrapView(wrapSnapshot(), 'UTC')).filter((s) => s.id === 'chapter')
  expect(chapters.map((s) => s.chapter)).toEqual([{ n: 1, total: 3 }, { n: 2, total: 3 }, { n: 3, total: 3 }])
})

test('the acts that have screens, each with its first; the intro belongs to the first and the end to the last', () => {
  const screens = storyScreens(buildWrapView(wrapSnapshot(), 'UTC'))
  const acts = storyActs(screens)
  expect(acts.map((a) => a.act)).toEqual(['year', 'games', 'rhythm', 'platforms', 'place'])
  expect(acts[0].first).toBe(0)
  expect(screens[0].act).toBe('year')
  expect(screens.at(-1)?.act).toBe('place')
  expect(storyActs(screens.filter((s) => s.act !== 'games')).map((a) => a.act)).not.toContain('games')
})

test('the curtain passes when the act or the platform changes, and not inside one', () => {
  const s = storyScreens(buildWrapView(wrapSnapshot(), 'UTC'))
  const at = (key: string) => s.find((x) => x.key === key)!
  expect(crossesCurtain(at('intro'), at('total'))).toBe(false)
  expect(crossesCurtain(at('split'), at('goty-achievements'))).toBe(true)
  expect(crossesCurtain(at('chapter:ra'), at('ra-top:ra'))).toBe(false)
  expect(crossesCurtain(at('ra-consoles:ra'), at('chapter:psn'))).toBe(true)
  expect(crossesCurtain(at('rarest'), at('chapter:ra'))).toBe(true)
})

test('RA has a "played" screen after its top only when hours are kept for three games or more (#227)', () => {
  const full = wrapSnapshot()
  expect(ids(full)).not.toContain('played:ra')
  const hours: Record<number, number> = { 1: 600, 2: 300, 3: 120 }
  const keys = ids({ ...full, games: full.games.map((g) => (g.source === 'ra' && hours[g.id] ? { ...g, minutes: hours[g.id] } : g)) })
  expect(keys.indexOf('played:ra')).toBe(keys.indexOf('ra-top:ra') + 1)
})
