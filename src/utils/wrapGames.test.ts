import { gameFacts, MAX_WRAP_GAMES, type GameMeta } from './wrapGames'
import type { YearUnlock } from './wrapUnlocks'

const unlock = (gameId: number, key: string, extra: Partial<YearUnlock> = {}): YearUnlock => ({
  source: 'ra', t: 1_770_000_000, gameId, key, title: key, gameTitle: `Game ${gameId}`, console: 'SNES', gameArt: `art${gameId}`, badge: null, points: 5, trueRatio: 10, hardcore: true, grade: null, rarity: null, ...extra,
})
const none = new Set<string>()

test('games with unlocks, most unlocks first, with their hours', () => {
  const unlocks = [unlock(1, 'a'), unlock(2, 'a'), unlock(2, 'b')]
  const { games, played, fresh } = gameFacts(unlocks, new Map([['ra:2', 90]]), new Map(), none, none)
  expect(games.map((g) => [g.id, g.unlocks, g.minutes])).toEqual([[2, 2, 90], [1, 1, null]])
  expect([played, fresh]).toEqual([2, 0])
})

test('a game with hours and no unlock is played and named from the meta; hours of an unknown game are ignored', () => {
  const meta = new Map<string, GameMeta>([['steam:7', { source: 'steam', id: 7, title: 'Hours only', console: null, art: 'cover' }]])
  const { games, played } = gameFacts([], new Map([['steam:7', 120], ['steam:8', 50], ['steam:9', 0]]), meta, none, none)
  expect(games).toEqual([{ source: 'steam', id: 7, title: 'Hours only', console: null, art: 'cover', unlocks: 0, minutes: 120, isNew: false }])
  expect(played).toBe(1)
})

test('new this year: known to the score and not played before; unknown history is never new', () => {
  const unlocks = [unlock(1, 'a'), unlock(2, 'a'), unlock(3, 'a')]
  const { games, fresh } = gameFacts(unlocks, new Map(), new Map(), new Set(['ra:1', 'ra:2']), new Set(['ra:2']))
  expect(games.find((g) => g.id === 1)?.isNew).toBe(true)
  expect(games.find((g) => g.id === 2)?.isNew).toBe(false)
  expect(games.find((g) => g.id === 3)?.isNew).toBe(false)
  expect(fresh).toBe(1)
})

test('the snapshot keeps a bounded number of games, but counts them all', () => {
  const unlocks = Array.from({ length: MAX_WRAP_GAMES + 5 }, (_, i) => unlock(i + 1, 'a'))
  const { games, played } = gameFacts(unlocks, new Map(), new Map(), none, none)
  expect(games).toHaveLength(MAX_WRAP_GAMES)
  expect(played).toBe(MAX_WRAP_GAMES + 5)
})
