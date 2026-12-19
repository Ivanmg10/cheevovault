import { applyPerfectOrder, buildPerfectGames, countPerfectGames, filterPerfects, perfectFilterOptions, groupPerfectsByMonth, groupPerfectsByYear, latestPerfects, perfectDates } from './perfectGames'
import { en } from '@/translations/en'
import type { PerfectGame } from './perfectGames'
import type { RetroAchievementsGameCompleted } from '@/types/types'
import type { SteamGameProgress } from '@/types/steam'
import { psnGameFixture } from '@/test-utils/psnFixtures'

function ra(id: number, title: string, over: Partial<RetroAchievementsGameCompleted> = {}): RetroAchievementsGameCompleted {
  return {
    GameID: id, Title: title, ImageIcon: `/Images/${id}.png`, ConsoleID: 1, ConsoleName: 'SNES',
    MaxPossible: 10, NumAwarded: 10, PctWon: '1.0', HardcoreMode: '1', ...over,
  }
}

function steam(id: number, title: string, over: Partial<SteamGameProgress> = {}): SteamGameProgress {
  return {
    _source: 'steam', id, title, imageIcon: `https://cdn/${id}.jpg`, consoleName: 'Steam',
    maxPossible: 10, numAwarded: 10, pctWon: 100, lastPlayed: '2024-01-01T00:00:00.000Z',
    playtimeForever: 100, playtime2Weeks: 0, imgLogoUrl: '', hasStats: true, achievementsLoaded: true, ...over,
  } as SteamGameProgress
}

describe('buildPerfectGames', () => {
  test('takes the perfect games of both platforms, keyed by platform and id', () => {
    const games = buildPerfectGames([ra(1, 'Zelda'), ra(2, 'Half done', { PctWon: '0.5' })], [steam(620, 'Portal 2'), steam(3, 'Started', { numAwarded: 3, pctWon: 30 })])
    expect(games.map((g) => g.key)).toEqual(['ra:1', 'steam:620'])
    expect(games[0]).toMatchObject({ source: 'ra', title: 'Zelda', subtitle: 'SNES', hardcore: true })
    expect(games[0].imageUrl).toBe('https://retroachievements.org/Images/1.png')
    expect(games[1]).toMatchObject({ source: 'steam', id: 620, subtitle: 'Steam', hardcore: false })
  })

  test('keeps the hardcore row when an RA game is perfect in both modes', () => {
    const softFirst = buildPerfectGames([ra(1, 'Zelda', { HardcoreMode: '0' }), ra(1, 'Zelda')], [])
    const hardFirst = buildPerfectGames([ra(1, 'Zelda'), ra(1, 'Zelda', { HardcoreMode: '0' })], [])
    expect(softFirst).toHaveLength(1)
    expect(softFirst[0].hardcore).toBe(true)
    expect(hardFirst[0].hardcore).toBe(true)
  })

  test('works with no Steam library at all', () => {
    expect(buildPerfectGames([ra(1, 'Zelda')])).toHaveLength(1)
  })
})

describe('countPerfectGames', () => {
  test('counts RA hardcore, RA softcore and Steam apart', () => {
    const games = buildPerfectGames([ra(1, 'A'), ra(2, 'B', { HardcoreMode: '0' })], [steam(620, 'C')])
    expect(countPerfectGames(games)).toEqual({ hc: 1, sc: 1, steam: 1, psn: 0, xbox: 0 })
  })
})

describe('applyPerfectOrder', () => {
  const games = buildPerfectGames([ra(1, 'Zelda'), ra(2, 'Alpha')], [steam(620, 'Portal 2')])

  test('follows the saved order, across platforms', () => {
    expect(applyPerfectOrder(games, ['steam:620', 'ra:1', 'ra:2']).map((g) => g.key)).toEqual(['steam:620', 'ra:1', 'ra:2'])
  })

  test('puts whatever the order does not name after it, by title', () => {
    expect(applyPerfectOrder(games, ['ra:1']).map((g) => g.title)).toEqual(['Zelda', 'Alpha', 'Portal 2'])
  })

  test('ignores keys for games that are no longer perfect, and repeated keys', () => {
    expect(applyPerfectOrder(games, ['ra:999', 'ra:1', 'ra:1']).map((g) => g.key)).toEqual(['ra:1', 'ra:2', 'steam:620'])
  })
})

describe('latestPerfects', () => {
  const award = (id: number, date: string, extra = 1, type = 'Mastery/Completion') => ({
    AwardedAt: date, AwardType: type, AwardData: id, AwardDataExtra: extra, Title: `Game ${id}`, ConsoleName: 'SNES', ImageIcon: `/Images/${id}.png`,
  })

  test('newest reliably dated completions first, three by default', () => {
    const steamGames = [
      steam(620, 'Portal 2', { lastPlayed: '2024-03-01T00:00:00Z', lastUnlock: '2024-03-01T00:00:00Z' }),
    ]
    const result = latestPerfects(
      [award(1, '2024-01-01T00:00:00Z'), award(2, '2024-05-01T00:00:00Z'), award(3, '2024-02-01T00:00:00Z')],
      steamGames,
    )
    expect(result.map((r) => r.key)).toEqual(['ra:2', 'steam:620', 'ra:3'])
  })

  test('only masteries and completions count, not beaten awards', () => {
    const result = latestPerfects([award(1, '2024-01-01T00:00:00Z', 1, 'Game Beaten')])
    expect(result).toEqual([])
  })

  test('one entry per RA game, at its latest date, hardcore when the mastery is', () => {
    const result = latestPerfects([award(1, '2024-01-01T00:00:00Z', 0), award(1, '2024-06-01T00:00:00Z', 1)])
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ date: '2024-06-01T00:00:00Z', hardcore: true, iconUrl: 'https://retroachievements.org/Images/1.png' })
  })
})

describe('collection helpers', () => {
  const award = (id: number, date: string, extra = 1) => ({
    AwardedAt: date, AwardType: 'Mastery/Completion', AwardData: id, AwardDataExtra: extra, Title: `G${id}`, ConsoleName: 'SNES', ImageIcon: '',
  })
  const games = buildPerfectGames([ra(1, 'A'), ra(2, 'B', { HardcoreMode: '0' }), ra(3, 'C')], [steam(620, 'Portal 2')])

  test('perfectDates: RA from its latest award, Steam from the latest unlock at 100%', () => {
    const dates = perfectDates([award(1, '2024-01-01T00:00:00Z'), award(1, '2025-03-01T00:00:00Z')], [steam(620, 'Portal 2', { lastPlayed: '2023-05-01T00:00:00Z', lastUnlock: '2023-04-01T00:00:00Z' })])
    expect(dates.get('ra:1')).toBe('2025-03-01T00:00:00Z')
    expect(dates.get('steam:620')).toBe('2023-04-01T00:00:00Z')
  })

  test('perfectDates: Steam uses lastUnlock, never a later replay session', () => {
    const g = steam(620, 'Portal 2', { lastPlayed: '2025-05-01T00:00:00Z', lastUnlock: '2022-03-01T00:00:00Z' })
    expect(perfectDates([], [g]).get('steam:620')).toBe('2022-03-01T00:00:00Z')
    expect(latestPerfects([], [g])[0].date).toBe('2022-03-01T00:00:00Z')
  })

  test('an incomplete Steam game gets no completion date even with unlock history', () => {
    const g = steam(620, 'Portal 2', { pctWon: 50, numAwarded: 5, lastUnlock: '2026-01-01T00:00:00Z' })
    expect(perfectDates([], [g]).has('steam:620')).toBe(false)
    expect(latestPerfects([], [g])).toEqual([])
  })

  test('groupPerfectsByYear: RA dates are UTC, so New Year does not shift the year', () => {
    const one = buildPerfectGames([ra(1, 'A')])
    const dates = new Map([['ra:1', '2024-12-31 23:30:00']])
    const year = groupPerfectsByYear(one, dates)[0].year
    expect(year).toBe(new Date(Date.UTC(2024, 11, 31, 23, 30)).getFullYear())
  })

  test('groupPerfectsByMonth: newest month first, newest game first, undated last, on the player own days', () => {
    const dates = new Map([
      ['ra:1', '2024-02-10T12:00:00Z'],
      ['ra:3', '2024-02-20T12:00:00Z'],
      ['ra:2', '2023-12-05T12:00:00Z'],
    ])
    const groups = groupPerfectsByMonth(games, dates)
    expect(groups.map((g) => g.month)).toEqual(['2024-02', '2023-12', null])
    expect(groups[0].games.map((g) => g.key)).toEqual(['ra:3', 'ra:1'])
    expect(groups[2].games.map((g) => g.key)).toEqual(['steam:620'])
  })

  test('filterPerfects picks one kind', () => {
    expect(filterPerfects(games, 'raHc').map((g) => g.key)).toEqual(['ra:1', 'ra:3'])
    expect(filterPerfects(games, 'raSc').map((g) => g.key)).toEqual(['ra:2'])
    expect(filterPerfects(games, 'steam').map((g) => g.key)).toEqual(['steam:620'])
    expect(filterPerfects(games, 'all')).toHaveLength(4)
  })

  test('groupPerfectsByYear: newest year first, newest game first, undated last', () => {
    const dates = new Map([
      ['ra:1', '2024-02-01T00:00:00Z'],
      ['ra:3', '2024-09-01T00:00:00Z'],
      ['steam:620', '2025-01-10T00:00:00Z'],
    ])
    expect(groupPerfectsByYear(games, dates).map((g) => [g.year, g.games.map((x) => x.key)])).toEqual([
      [2025, ['steam:620']],
      [2024, ['ra:3', 'ra:1']],
      [null, ['ra:2']],
    ])
  })
})

const psnGame = (id: number, pctWon: number, lastPlayed = '2024-01-02T00:00:00.000Z') => psnGameFixture({
  id, titleId: `NPWR${String(Math.floor(id / 100)).padStart(5, '0')}_${String(id % 100).padStart(2, '0')}`,
  service: 'trophy2', title: `PS ${id}`, imageIcon: `https://psn/${id}.png`, consoleName: 'PS5',
  maxPossible: 10, numAwarded: Math.round(pctWon / 10), pctWon, lastPlayed,
  earned: { bronze: 1, silver: 0, gold: 0, platinum: pctWon >= 100 ? 1 : 0 },
  defined: { bronze: 9, silver: 0, gold: 0, platinum: 1 },
  lastTrophyAt: lastPlayed, completedAt: lastPlayed, playtimeMinutes: null, playedAs: [], playCount: null, coverUrl: null, heroUrl: null,
})

describe('PSN', () => {
  test('perfectDates: a PSN game that is not completed gets no date (UT-10)', () => {
    const dates = perfectDates([], [], [psnGame(100, 100), psnGame(200, 50)])
    expect(dates.get('psn:100')).toBe('2024-01-02T00:00:00.000Z')
    expect(dates.has('psn:200')).toBe(false)
  })

  test('a PSN game at 100% is perfect, dated by its base completion', () => {
    const games = buildPerfectGames([], [], [psnGame(100, 100), psnGame(200, 50)])
    expect(games.map((g) => g.key)).toEqual(['psn:100'])
    expect(countPerfectGames(games)).toEqual({ hc: 0, sc: 0, steam: 0, psn: 1, xbox: 0 })
    expect(filterPerfects(games, 'psn')).toHaveLength(1)
    expect(perfectDates([], [], [psnGame(100, 100)]).get('psn:100')).toBe('2024-01-02T00:00:00.000Z')
  })

  test('the latest perfects take PSN in date order', () => {
    const latest = latestPerfects([], [], 3, [psnGame(100, 100, '2024-01-01T00:00:00Z'), psnGame(200, 100, '2024-02-01T00:00:00Z')])
    expect(latest.map((g) => g.key)).toEqual(['psn:200', 'psn:100'])
  })

  test('newer DLC activity does not replace the base completion date', () => {
    const game = psnGame(100, 100, '2026-03-01T00:00:00Z')
    game.completedAt = '2021-05-10T10:00:00Z'
    expect(perfectDates([], [], [game]).get('psn:100')).toBe('2021-05-10T10:00:00Z')
    expect(latestPerfects([], [], 3, [game])[0].date).toBe('2021-05-10T10:00:00Z')
  })
})

describe('Xbox', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pg = require('./perfectGames') as typeof import('./perfectGames')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { xboxGameFixture } = require('@/test-utils/xboxFixtures') as typeof import('@/test-utils/xboxFixtures')

  const done = xboxGameFixture({ id: 730, title: 'Halo', pctWon: 100, lastPlayed: '2026-03-01T00:00:00Z', completedAt: '2026-02-01T00:00:00Z' })
  const half = xboxGameFixture({ id: 731, title: 'Half', pctWon: 50 })

  test('a game at 100 % is perfect, and counted as Xbox', () => {
    const games = pg.buildPerfectGames([], [], [], [done, half])
    expect(games).toHaveLength(1)
    expect(games[0]).toMatchObject({ key: 'xbox:730', source: 'xbox', title: 'Halo', hardcore: false })
    expect(pg.countPerfectGames(games)).toEqual({ hc: 0, sc: 0, steam: 0, psn: 0, xbox: 1 })
  })

  test('its latest unlocked achievement dates the completed set, not its last session', () => {
    expect(pg.perfectDates([], [], [], [done]).get('xbox:730')).toBe('2026-02-01T00:00:00Z')
    expect(pg.latestPerfects([], [], 3, [], [done, half])).toMatchObject([{ key: 'xbox:730', date: '2026-02-01T00:00:00Z' }])
  })

  test('a perfect game with no known completion timestamp is not in the latest', () => {
    expect(pg.latestPerfects([], [], 3, [], [xboxGameFixture({ id: 1, pctWon: 100, lastPlayed: null })])).toEqual([])
  })

  test('the Xbox filter keeps only Xbox games', () => {
    const games = pg.buildPerfectGames([], [], [], [done])
    expect(pg.filterPerfects(games, 'xbox')).toHaveLength(1)
    expect(pg.filterPerfects(games, 'psn')).toHaveLength(0)
  })
})

describe('perfectFilterOptions', () => {
  const game = (source: PerfectGame['source'], hardcore = false) => ({ source, hardcore }) as PerfectGame
  const games = [game('ra', true), game('ra'), game('steam'), game('steam'), game('psn'), game('xbox')]
  const values = (platform: Parameters<typeof perfectFilterOptions>[1]) => perfectFilterOptions(games, platform, en, 'en').map((o) => o.value)

  test('every chip with no platform, Xbox only when it has games', () => {
    expect(values(null)).toEqual(['all', 'raHc', 'raSc', 'steam', 'psn', 'xbox'])
    expect(perfectFilterOptions(games.slice(0, 5), null, en, 'en').map((o) => o.value)).not.toContain('xbox')
  })

  test('one platform keeps its own chip; RA keeps hardcore and softcore', () => {
    expect(values('steam')).toEqual(['all', 'steam'])
    expect(values('ra')).toEqual(['all', 'raHc', 'raSc'])
  })

  test('labels carry the counts', () => {
    expect(perfectFilterOptions(games, 'steam', en, 'en').map((o) => o.label)).toEqual([`${en.cards.filterAll} 6`, 'Steam 2'])
  })
})
