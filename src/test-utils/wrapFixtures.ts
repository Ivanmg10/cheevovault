import type { GameSource } from '@/types/game'
import { WRAP_VERSION, type WrapCompleted, type WrapGame, type WrapNamed, type WrapRare, type WrapSnapshot, type WrapUnlock } from '@/types/wrap'
import { NAMED_ENDS, unlockName } from '@/utils/wrapUnlocks'

/**
 * A snapshot with the figures of the owner's own year as the canvas drew it (to 20 November 2026): 2,102 unlocks,
 * 64 games, RA 1,613, PSN 379, Steam 110. Deterministic: the same snapshot every run. Unlock times are in the
 * afternoon and evening UTC, so a test that counts days passes the zone it means.
 */
export const OWNER = { total: 2102, ra: 1613, psn: 379, steam: 110, games: 64 }

const MONTH_UNLOCKS = [134, 143, 109, 352, 413, 264, 169, 163, 123, 176, 56, 0]
/** The canvas's unlocks by hour of day, midnight first: the evening peak. */
const HOURS = [52, 23, 13, 3, 0, 0, 0, 1, 59, 147, 125, 134, 156, 126, 119, 147, 143, 125, 109, 115, 129, 94, 164, 118]

type Named = { source: GameSource; id: number; title: string; console: string | null; unlocks: number; minutes: number | null; isNew: boolean }

const NAMED: Named[] = [
  { source: 'ra', id: 1, title: 'Yu-Gi-Oh! Forbidden Memories', console: 'PlayStation', unlocks: 121, minutes: null, isNew: true },
  { source: 'ra', id: 2, title: 'Pokémon Emerald', console: 'Game Boy Advance', unlocks: 117, minutes: null, isNew: true },
  { source: 'ra', id: 3, title: 'Dragon Ball Z: Budokai Tenkaichi 3', console: 'PlayStation 2', unlocks: 111, minutes: null, isNew: false },
  { source: 'ra', id: 4, title: 'Need for Speed: Carbon', console: 'PlayStation 2', unlocks: 109, minutes: null, isNew: true },
  { source: 'ra', id: 5, title: 'Dragon Ball Z: Budokai Tenkaichi 2', console: 'PlayStation 2', unlocks: 107, minutes: null, isNew: true },
  { source: 'ra', id: 6, title: 'Ratchet & Clank', console: 'PlayStation 2', unlocks: 105, minutes: null, isNew: true },
  { source: 'psn', id: 201, title: 'Assassin\'s Creed The Ezio Collection', console: 'PS4', unlocks: 51, minutes: 46 * 60, isNew: true },
  { source: 'psn', id: 202, title: 'Call of Duty: Black Ops II', console: 'PS3', unlocks: 43, minutes: 38 * 60, isNew: true },
  { source: 'psn', id: 203, title: 'Saints Row IV', console: 'PS4', unlocks: 66, minutes: 34 * 60, isNew: false },
  { source: 'psn', id: 204, title: 'Jak II', console: 'PS4', unlocks: 39, minutes: 20 * 60, isNew: true },
  { source: 'steam', id: 301, title: 'Inazuma Eleven', console: null, unlocks: 11, minutes: 31 * 60, isNew: true },
  { source: 'steam', id: 302, title: 'Old School RuneScape', console: null, unlocks: 29, minutes: 16 * 60, isNew: false },
  { source: 'steam', id: 303, title: 'Slay the Spire', console: null, unlocks: 21, minutes: 14 * 60, isNew: true },
  { source: 'steam', id: 304, title: 'Grand Theft Auto IV', console: null, unlocks: 6, minutes: 12 * 60, isNew: true },
]

/** The games a platform's remaining unlocks belong to: filler titles, one unlock count each. */
function fillers(source: GameSource, from: number, games: number, unlocks: number): Named[] {
  return Array.from({ length: games }, (_, i) => ({
    source,
    id: from + i,
    title: `${source.toUpperCase()} game ${i + 1}`,
    console: source === 'psn' ? 'PS5' : source === 'ra' ? 'SNES' : null,
    unlocks: Math.floor(unlocks / games) + (i < unlocks % games ? 1 : 0),
    minutes: source === 'ra' ? null : 60 + i * 30,
    isNew: i % 4 !== 0,
  }))
}

const sum = (list: Named[], source: GameSource) => list.filter((g) => g.source === source).reduce((a, g) => a + g.unlocks, 0)
const FILLERS = [
  ...fillers('ra', 100, 40, OWNER.ra - sum(NAMED, 'ra')),
  ...fillers('psn', 250, 6, OWNER.psn - sum(NAMED, 'psn')),
  ...fillers('steam', 350, 4, OWNER.steam - sum(NAMED, 'steam')),
]
const ALL_GAMES = [...NAMED, ...FILLERS]

/** A small seeded generator (mulberry32): the fixture must be the same on every run. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildUnlocks(): WrapUnlock[] {
  const rand = seeded(2026)
  const pool = ALL_GAMES.flatMap((g) => Array.from({ length: g.unlocks }, (_, i) => [g, i] as const))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const hourPool = HOURS.flatMap((n, hour) => Array.from({ length: n }, () => hour))
  const out: WrapUnlock[] = []
  let at = 0
  MONTH_UNLOCKS.forEach((count, month) => {
    for (let i = 0; i < count; i++, at++) {
      const [game, n] = pool[at]
      // Days cluster: most of a month's unlocks fall in a few days, as a binge does.
      const day = 1 + Math.floor(Math.pow(rand(), 1.6) * 27)
      const hour = hourPool[Math.floor(rand() * hourPool.length)]
      out.push([Date.UTC(2026, month, day, hour, Math.floor(rand() * 60)) / 1000, game.source, game.id, `${game.id}-${n}`])
    }
  })
  return out.sort((a, b) => a[0] - b[0])
}

const rare = (source: GameSource, gameId: number, gameTitle: string, title: string, rarity: number, t: string): WrapRare => ({
  source,
  gameId,
  gameTitle,
  title,
  badge: source === 'ra' ? `https://media.retroachievements.org/Badge/0${gameId}.png` : `https://img.example/${gameId}.png`,
  rarity,
  t: Date.parse(t) / 1000,
})

const done = (source: GameSource, id: number, title: string, at: string, kind: WrapCompleted['kind']): WrapCompleted => ({ source, id, title, console: null, art: null, at, kind })

/** Names for the first and last unlocks, as the builder keeps them. */
function namedEnds(unlocks: WrapUnlock[]): Record<string, WrapNamed> {
  const ends = [...unlocks.slice(0, NAMED_ENDS), ...unlocks.slice(-NAMED_ENDS)]
  return Object.fromEntries(ends.map(([, source, id, key]) => [unlockName(source, id, key), { title: `Achievement ${key}`, badge: `https://img.example/b${id}.png` }]))
}

/** The owner's year, whole. `over` replaces any part. */
export function wrapSnapshot(over: Partial<WrapSnapshot> = {}): WrapSnapshot {
  const unlocks = buildUnlocks()
  const games: WrapGame[] = ALL_GAMES.map((g) => ({ source: g.source, id: g.id, title: g.title, console: g.console, art: null, unlocks: g.unlocks, minutes: g.minutes, isNew: g.isNew }))
  return {
    version: WRAP_VERSION,
    year: 2026,
    pass: 1,
    builtAt: '2026-11-21T10:00:00.000Z',
    from: Date.UTC(2025, 11, 31, 10) / 1000,
    cut: Date.UTC(2026, 11, 24, 10) / 1000,
    joinedThisYear: false,
    platforms: ['ra', 'psn', 'steam'],
    failed: [],
    unlocks,
    named: namedEnds(unlocks),
    games,
    gamesPlayed: OWNER.games,
    gamesNew: games.filter((g) => g.isNew).length,
    completed: [
      done('ra', 1, 'Yu-Gi-Oh! Forbidden Memories', '2026-05-24T10:00:00.000Z', 'mastery'),
      done('ra', 2, 'Pokémon Emerald', '2026-05-24T12:00:00.000Z', 'completion'),
      done('psn', 203, 'Saints Row IV', '2026-08-02T18:00:00.000Z', 'platinum'),
      done('steam', 302, 'Old School RuneScape', '2026-01-06T20:00:00.000Z', 'perfect'),
    ],
    rarest: [
      rare('psn', 202, 'Call of Duty: Black Ops II', 'Trapped in Time', 0.6, '2026-09-25T20:00:00.000Z'),
      rare('ra', 2, 'Pokémon Emerald', 'Champion of Hoenn', 1.4, '2026-05-20T20:00:00.000Z'),
      rare('steam', 301, 'Inazuma Eleven', 'Camino a la victoria de los héroes', 1.2, '2026-10-12T20:00:00.000Z'),
    ],
    hoursSince: '2026-11-21',
    ra: {
      unlocks: OWNER.ra,
      hardcore: 1450,
      softcore: 163,
      points: 9224,
      truePoints: 26288,
      retroRatio: 2.85,
      mostValuable: { source: 'ra', gameId: 3, gameTitle: 'Dragon Ball Z: Budokai Tenkaichi 3', title: 'All About Hercule, Hear it Here', badge: 'https://media.retroachievements.org/Badge/03.png', points: 25, t: Date.parse('2026-04-09T20:00:00.000Z') / 1000 },
      consoles: [{ name: 'PlayStation 2', games: 14, unlocks: 802 }, { name: 'Game Boy Advance', games: 6, unlocks: 310 }, { name: 'PlayStation', games: 5, unlocks: 244 }, { name: 'SNES', games: 9, unlocks: 257 }],
      rarest: [rare('ra', 2, 'Pokémon Emerald', 'Champion of Hoenn', 1.4, '2026-05-20T20:00:00.000Z')],
    },
    steam: { unlocks: OWNER.steam, games: 5, avgRarity: 18.4, perfect: 2, rarest: [rare('steam', 301, 'Inazuma Eleven', 'Camino a la victoria de los héroes', 1.2, '2026-10-12T20:00:00.000Z'), rare('steam', 303, 'Slay the Spire', 'Heart breaker', 3.1, '2026-02-02T20:00:00.000Z')] },
    psn: {
      unlocks: OWNER.psn,
      games: 11,
      grades: { platinum: 3, gold: 17, silver: 52, bronze: 307 },
      ps4: { games: 6, unlocks: 240 },
      ps5: { games: 5, unlocks: 139 },
      rarest: [rare('psn', 202, 'Call of Duty: Black Ops II', 'Trapped in Time', 0.6, '2026-09-25T20:00:00.000Z')],
    },
    points: { total: 4120, bySource: { ra: 2500, psn: 1200, steam: 420 }, months: [200, 230, 180, 520, 610, 400, 290, 260, 340, 410, 480, 0] },
    figures: { achievements: OWNER.total, completed: 4, streak: 35, points: 4120 },
    comparisons: {
      achievements: { value: OWNER.total, percent: 97, players: 412 },
      completed: { value: 4, percent: 61, players: 412 },
      streak: { value: 35, percent: 88, players: 412 },
    },
    ...over,
  }
}
