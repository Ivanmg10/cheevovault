const { ra, raDate } = require('../catalog.js')
const { personas } = require('../personas.js')
const { forUser } = require('../platform-avatars.js')
const consoles = { 'Game Boy Color': 6, GameCube: 16, SNES: 3, 'Nintendo 64': 2, 'Game Boy Advance': 5, Dreamcast: 40 }
const latest = [...ra].sort((a, b) => a.played - b.played)

function summary(g) {
  const points = g.achievements.reduce((sum, a) => sum + a.Points, 0)
  const won = g.achievements.reduce((sum, a) => sum + (a.days === null ? 0 : a.Points), 0)
  return {
    ID: g.raId, GameID: g.raId, Title: g.title, GameTitle: g.title, ImageIcon: new URL(g.cover).pathname,
    ConsoleID: consoles[g.console], ConsoleName: g.console, MaxPossible: g.total, NumAwarded: g.earned,
    HighestAwardKind: g.award ?? null, HighestAwardDate: g.award ? raDate(g.played) : null,
    PctWon: String(g.earned / g.total), HardcoreMode: '1',
    NumPossibleAchievements: g.total, PossibleScore: points, ScoreAchieved: won, ScoreAchievedHardcore: won,
    NumAchieved: g.earned, NumAchievedHardcore: g.earned, Console: g.console, AchievementsPublished: g.total,
  }
}

function details(g, empty) {
  if (!g) return {}
  const achievements = g.achievements.map(a => {
    const date = empty || a.days === null ? null : raDate(a.days)
    return { ...a, days: empty ? null : a.days, DateEarned: date, DateEarnedHardcore: date }
  })
  const earned = empty ? 0 : g.earned
  const percent = Math.round(100 * earned / g.total) + '%'
  return {
    ...summary(empty ? { ...g, earned, award: null, achievements } : g),
    ImageBoxArt: new URL(g.cover).pathname, NumAchievements: g.total,
    NumDistinctPlayers: g.players, NumDistinctPlayersHardcore: g.players, NumAwardedToUser: earned,
    NumAwardedToUserHardcore: earned, UserCompletion: percent, UserCompletionHardcore: percent,
    UserTotalPlaytime: empty ? 0 : (g.hours ?? 0) * 3600,
    Achievements: Object.fromEntries(achievements.map(a => [a.ID, a])),
  }
}

function awards(games) {
  const visible = games.filter(g => g.award).map(g => ({
    AwardedAt: raDate(g.played), AwardType: g.award === 'mastered' ? 'Mastery/Completion' : 'Game Beaten',
    AwardData: g.raId, AwardDataExtra: 1, Title: g.title, ConsoleName: g.console, ImageIcon: new URL(g.cover).pathname,
  }))
  return {
    TotalAwardsCount: visible.length, MasteryAwardsCount: visible.filter(a => a.AwardType === 'Mastery/Completion').length,
    BeatenHardcoreAwardsCount: visible.filter(a => a.AwardType === 'Game Beaten').length,
    CompletionAwardsCount: 0, BeatenSoftcoreAwardsCount: 0, EventAwardsCount: 0, VisibleUserAwards: visible,
  }
}

function recent(games) {
  return games.flatMap(g => g.achievements.filter(a => a.days !== null).map(a => ({
    ...a, AchievementID: a.ID, GameID: g.raId, GameTitle: g.title, ConsoleName: g.console,
    GameIcon: new URL(g.cover).pathname, HardcoreMode: '1', Date: raDate(a.days),
  }))).sort((a, b) => b.Date.localeCompare(a.Date))
}

function profile(User, empty) {
  const avatar = forUser('ra', User)
  return {
    User, ID: 100 + personas.findIndex(p => p.username === User), UserPic: avatar ? 'http://127.0.0.1:' + (process.env.MOCK_PORT ?? 3100) + avatar : '', MemberSince: raDate(360),
    Motto: 'One more level', RichPresenceMsg: empty ? '' : latest[0].title, LastGameID: empty ? null : latest[0].raId,
    TotalPoints: empty ? 0 : 1450, TotalTruePoints: empty ? 0 : 2300, TotalSoftcorePoints: 0,
  }
}

module.exports = function raRouter({ pathname, searchParams: q }) {
  const action = pathname.match(/^\/API\/API_Get(\w+)\.php$/)?.[1]
  const user = q.get('u') ?? personas.find(p => p.key && p.key === q.get('y'))?.username ?? 'ivanxmarine'
  const empty = user === 'vacio'
  const games = empty ? [] : ra
  const game = ra.find(g => g.raId === Number(q.get('g') ?? q.get('i')))
  const page = Results => ({ Results, Count: Results.length, Total: Results.length })
  const routes = {
    UserProfile: () => profile(user, empty),
    Game: () => details(game, empty),
    GameInfoAndUserProgress: () => details(game, empty),
    GameHashes: () => page([]),
    Comments: () => ({ ...page([]), Comments: [] }),
    AchievementUnlocks: () => ({ Unlocks: [], TotalPlayers: 0, UnlocksCount: 0 }),
    GameList: () => ra.map(summary).filter(g => g.ConsoleID === Number(q.get('i'))),
    UserCompletedGames: () => games.map(summary),
    UserCompletionProgress: () => page(games.map(g => ({
      ...summary(g), NumPossibleAchievements: g.total, NumAwardedHardcore: g.earned,
      MostRecentAwardedDate: raDate(Math.min(...g.achievements.map(a => a.days ?? Infinity))),
    }))),
    UserAwards: () => awards(games),
    UserRankAndScore: () => ({ Score: empty ? 0 : 1450, SoftcoreScore: 0, Rank: empty ? null : 1250 }),
    UserWantToPlayList: () => page([]),
    UserRecentAchievements: () => {
      const minutes = Number(q.get('m') ?? 60)
      return recent(games).filter(a => a.days * 24 * 60 <= minutes).slice(0, Number(q.get('c') ?? 50))
    },
    UserRecentlyPlayedGames: () => empty ? [] : latest.map(g => ({ ...summary(g), LastPlayed: raDate(g.played), NumAchievements: g.total })),
    AchievementsEarnedBetween: () => recent(games).filter(a => {
      const t = Date.parse(a.Date.replace(' ', 'T') + 'Z') / 1000
      return t >= Number(q.get('f')) && t <= Number(q.get('t') ?? Infinity)
    }),
  }
  if (!Object.hasOwn(routes, action)) return null
  if (user === 'fallos' || q.get('y') === 'key_fallos') return Response.json({}, { status: 500 })
  return Response.json(routes[action]())
}
module.exports.profile = profile
