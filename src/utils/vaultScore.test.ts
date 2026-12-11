import {
  difficultyMultiplier,
  looksUnlockedByTool,
  RULES_VERSION,
  provisionalScore,
  rarestEarned,
  RARITY_UNKNOWN,
  rarityMultiplier,
  scoreGame,
  shrinkRarity,
  stackFactors,
  stackKey,
  type ScoreAchievement,
} from './vaultScore'
import { exampleScores } from './vaultExamples'

const lin = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => a + (b - a) * (n === 1 ? 0 : i / (n - 1)))
const all = (list: { w: number; r: number }[], earnedAt = '2026-10-01T10:00:00Z'): ScoreAchievement[] =>
  list.map(({ w, r }) => ({ native: w, rarity: r, earned: true, earnedAt }))

describe('scoreGame balance', () => {
  const score = exampleScores()

  it('scores the same finished game within 10 % on every platform', () => {
    const same = [score.psn, score.steam, score.xbox, score.ra]
    const avg = same.reduce((s, x) => s + x, 0) / same.length
    expect((Math.max(...same) - Math.min(...same)) / avg).toBeLessThanOrEqual(0.11)
  })

  it('gives an easy game about a third of a demanding one, and a 5000-achievement game no more', () => {
    expect(score.quick / score.psn).toBeGreaterThan(0.25)
    expect(score.quick / score.psn).toBeLessThan(0.45)
    expect(score.spam / score.psn).toBeLessThan(0.45)
  })
})

describe('scoreGame', () => {
  it('is zero with nothing earned', () => {
    expect(scoreGame([{ native: 10, rarity: 50, earned: false, earnedAt: null }])).toEqual({ points: 0, earned: 0, total: 1, completed: false, unlocks: [], rarest: null, hardness: null })
  })

  it('adds a fifth for a finished game on the supplied base date, not the latest DLC unlock', () => {
    const list: ScoreAchievement[] = lin(5, 90, 10).map((r, i) => ({ native: 1, rarity: r, earned: true, earnedAt: `2026-10-0${i + 1}T12:00:00Z` }))
    const done = scoreGame(list, undefined, '2021-05-10T12:00:00Z')
    const partial = scoreGame(list.map((a, i) => (i === 4 ? { ...a, earned: false, earnedAt: null } : a)))
    expect(done.completed).toBe(true)
    expect(partial.completed).toBe(false)
    expect(done.unlocks[0][0]).toBe(Date.UTC(2021, 4, 10) / 1000)
    expect(done.points).toBe(done.unlocks.reduce((s, [, p]) => s + p, 0))
  })

  it('keeps the completion bonus out of dated periods when the base date is unknown', () => {
    const list = all(lin(5, 90, 10).map((r) => ({ w: 1, r })), '2026-10-05T12:00:00Z')
    const done = scoreGame(list)
    expect(done.unlocks[0][0]).toBe(0)
    expect(done.unlocks.some(([time]) => time === Date.UTC(2026, 9, 5) / 1000)).toBe(true)
  })

  it('halves softcore unlocks and never counts them as finished', () => {
    const hard = scoreGame(all(lin(5, 80, 20).map((r) => ({ w: 5, r }))))
    const soft = scoreGame(all(lin(5, 80, 20).map((r) => ({ w: 5, r }))).map((a) => ({ ...a, softcore: true })))
    expect(soft.completed).toBe(false)
    expect(soft.points).toBeCloseTo(hard.points / 1.2 / 2, -1)
  })

  it('groups unlocks by day and keeps unknown dates apart', () => {
    const s = scoreGame([
      { native: 1, rarity: 50, earned: true, earnedAt: '2026-10-01T01:00:00Z' },
      { native: 1, rarity: 40, earned: true, earnedAt: '2026-10-01T23:00:00Z' },
      { native: 1, rarity: 30, earned: true, earnedAt: null },
      { native: 1, rarity: 20, earned: false, earnedAt: null },
      { native: 1, rarity: 10, earned: false, earnedAt: null },
    ])
    expect(s.unlocks.map(([t]) => t)).toEqual([0, Date.UTC(2026, 9, 1) / 1000])
  })

  it('falls back to native weights when the platform gives no rarity', () => {
    const s = scoreGame([
      { native: 90, rarity: null, earned: true, earnedAt: null },
      { native: 10, rarity: null, earned: false, earnedAt: null },
    ])
    expect(s.points).toBe(Math.round(1000 * 0.9 * 1.5 * 0.7))
  })

  it('softens RA rarities measured on very few players', () => {
    expect(shrinkRarity(100, 3)).toBeLessThan(40)
    expect(shrinkRarity(33, 500)).toBe(33)
  })
})

describe('multipliers', () => {
  it('rarity goes from ×1 to ×4 and stops at 0.1 %', () => {
    expect(rarityMultiplier(1)).toBe(1)
    expect(rarityMultiplier(0.1)).toBeCloseTo(2)
    expect(rarityMultiplier(0.00001)).toBeCloseTo(4)
  })
  it('difficulty goes from ×0.4 to ×1', () => {
    expect(difficultyMultiplier(1)).toBeCloseTo(0.4)
    expect(difficultyMultiplier(0.1)).toBeCloseTo(1)
    expect(difficultyMultiplier(0.01)).toBeCloseTo(1)
  })
})

describe('rarest earned', () => {
  const a = (rarity: number | null, earned = true): ScoreAchievement => ({ native: 1, rarity, earned, earnedAt: null })

  it('is the lowest rarity among the earned achievements, whatever the platform gave', () => {
    expect(rarestEarned([a(40), a(3.5), a(0.8, false), a(12)])).toBe(3.5)
  })

  it('leaves out achievements with no rarity (null or 0) and says null when none has one', () => {
    expect(rarestEarned([a(null), a(0), a(9)])).toBe(9)
    expect(rarestEarned([a(null), a(0)])).toBeNull()
    expect(rarestEarned([a(2, false)])).toBeNull()
  })

  it('scoreGame carries it, not softened by the few-players rule', () => {
    const list = [a(2), a(30), a(50)]
    expect(scoreGame(list).rarest).toBe(2)
    expect(scoreGame(list, 5).rarest).toBe(2)
  })

  it('is null for a game with nothing earned and for a provisional stand-in; the stored sentinel is below zero', () => {
    expect(scoreGame([a(5, false)]).rarest).toBeNull()
    expect(provisionalScore(0.5, 3, 6, false).rarest).toBeNull()
    expect(RARITY_UNKNOWN).toBeLessThan(0)
  })
})

describe('hardness of the hardest earned achievement (#171)', () => {
  const a = (rarity: number | null, earned = true): ScoreAchievement => ({ native: 1, rarity, earned, earnedAt: null })
  const five = (rs: number[]) => rs.map((r) => a(r))

  it('is log10 of how many times rarer the rarest earned one is than the commonest of the game', () => {
    // 5 achievements: relative to the most common (80 %): 2 / 80 = 0.025.
    expect(scoreGame(five([2, 30, 50, 60, 80])).hardness).toBeCloseTo(Math.log10(40))
  })

  it('compares platforms: the same shape in a trophy % and in a Steam global % is the same hardness', () => {
    const psn = scoreGame(five([0.5, 5, 20, 25, 30])).hardness!
    const steam = scoreGame(five([1, 10, 40, 50, 60])).hardness!
    expect(psn).toBeCloseTo(steam)
    expect(psn).toBeCloseTo(Math.log10(60))
  })

  it('a game whose hardest is as common as the commonest is 0, and a rarer hardest is harder', () => {
    expect(scoreGame(five([50, 50, 50, 50, 50])).hardness).toBeCloseTo(0)
    expect(scoreGame(five([10, 50, 50, 50, 60])).hardness!).toBeLessThan(scoreGame(five([1, 50, 50, 50, 60])).hardness!)
  })

  it('is floored at 0.1 % of the commonest, as the points are', () => {
    expect(scoreGame(five([0.01, 50, 60, 70, 100])).hardness).toBeCloseTo(3)
  })

  it('counts only the earned ones for the rarest, but every rarity for the commonest', () => {
    const list = [a(1, false), a(10), a(40), a(80, false), a(60)]
    expect(scoreGame(list).hardness).toBeCloseTo(Math.log10(80 / 10))
  })

  it('with fewer than five achievements there is no commonest: it is against 100 %, as the points are', () => {
    expect(scoreGame([a(2), a(30), a(50)]).hardness).toBeCloseTo(Math.log10(100 / 2))
  })

  it('RA softens a rarity measured on few players, as the points do (the share shown is not softened)', () => {
    const list = five([2, 30, 50, 60, 80])
    expect(scoreGame(list, 5).hardness!).toBeLessThan(scoreGame(list).hardness!)
    expect(scoreGame(list, 5).rarest).toBe(2)
  })

  it('is null when nothing earned has a rarity, for a game with nothing earned and for a stand-in; it never moves the points', () => {
    expect(scoreGame([a(null), a(null), a(40, false)]).hardness).toBeNull()
    expect(scoreGame([a(5, false)]).hardness).toBeNull()
    expect(provisionalScore(0.5, 3, 6, false).hardness).toBeNull()
    const list = five([2, 30, 50, 60, 80])
    expect(scoreGame(list).points).toBe(scoreGame(list.map((x) => ({ ...x }))).points)
  })
})

describe('provisionalScore', () => {
  it('uses the median multipliers and no date', () => {
    expect(provisionalScore(0.5, 10, 20, false)).toEqual({ points: 525, earned: 10, total: 20, completed: false, unlocks: [[0, 525]], rarest: null, hardness: null })
    expect(provisionalScore(0, 0, 20, false).points).toBe(0)
  })
})

describe('looksUnlockedByTool', () => {
  const at = (iso: string) => ({ native: 1, rarity: 10, earned: true, earnedAt: iso })
  it('spots most achievements on one second', () => {
    expect(looksUnlockedByTool(Array.from({ length: 12 }, () => at('2026-01-01T00:00:00Z')))).toBe(true)
  })
  it('leaves real play and short lists alone', () => {
    expect(looksUnlockedByTool(Array.from({ length: 12 }, (_, i) => at(`2026-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`)))).toBe(false)
    expect(looksUnlockedByTool(Array.from({ length: 5 }, () => at('2026-01-01T00:00:00Z')))).toBe(false)
  })
})

describe('stacks', () => {
  it('reads regional and console copies as one title', () => {
    expect(stackKey('Tales of Arise (PS4)')).toBe(stackKey('Tales of Arise™ PS5'))
    expect(stackKey('Ratchet & Clank [EU]')).toBe(stackKey('Ratchet & Clank'))
    expect(stackKey('Dark Souls')).not.toBe(stackKey('Dark Souls II'))
  })
  it('keeps the best copy whole, the second at half and the rest at a tenth', () => {
    expect(stackFactors([{ key: 'a', points: 100 }, { key: 'a', points: 300 }, { key: 'b', points: 50 }, { key: 'a', points: 200 }])).toEqual([0.1, 1, 1, 0.5])
  })
})

describe('RULES_VERSION', () => {
  it('moved with the PSN verification gate (#176): stored scores of an older version are scored again', () => {
    expect(RULES_VERSION).toBeGreaterThanOrEqual(4)
  })
})
