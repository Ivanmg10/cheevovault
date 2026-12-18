const { personas } = require('../personas.js')
const { xbox, date } = require('../catalog.js')
const { forUser } = require('../platform-avatars.js')
const { xbox: xuid, username } = personas.find(p => p.xbox)
const gamerpic = forUser('xbox', username)

const titles = xbox.map(({ titleId, name, cover, devices, mediaItemType, played, achievements }) => {
  const earned = achievements.filter(a => a[3] !== null)
  const score = list => list.reduce((sum, a) => sum + a[2], 0)
  return {
    titleId, name, devices, mediaItemType, displayImage: cover,
    achievement: {
      currentAchievements: earned.length, totalAchievements: achievements.length,
      currentGamerscore: score(earned), totalGamerscore: score(achievements),
      progressPercentage: Math.round(score(earned) * 100 / score(achievements)),
    },
    titleHistory: { lastTimePlayed: date(played) },
  }
})

function achievements(game, earnedOnly) {
  const rows = game.achievements.map(([name, description, gamerscore, days], i) => {
    const unlocked = days !== null
    const timeUnlocked = unlocked ? date(days) : null
    if (game.mediaItemType === 'Xbox360Game') {
      return { id: i + 1, titleId: Number(game.titleId), name, description, gamerscore,
        unlocked: earnedOnly && unlocked, timeUnlocked: earnedOnly ? timeUnlocked : null }
    }
    return {
      id: String(i + 1), name, description, progressState: unlocked ? 'Achieved' : 'NotStarted',
      progression: { timeUnlocked }, rewards: [{ type: 'Gamerscore', value: String(gamerscore) }],
      mediaAssets: [{ type: 'Icon', url: game.cover }],
    }
  })
  return earnedOnly ? rows.filter(a => a.unlocked) : rows
}

const ok = content => Response.json({ code: 200, content })
module.exports = function xboxRouter({ pathname }) {
  if (pathname === '/v2/friends/search') return ok({ profileUsers: [{ id: xuid, settings: [
    { id: 'Gamertag', value: 'MockCompleto' }, { id: 'Gamerscore', value: '30' },
    ...(gamerpic ? [{ id: 'GameDisplayPicRaw', value: gamerpic }] : []),
  ] }] })
  if (/^\/v2\/titles\/\d+$/.test(pathname)) return ok({ titles, achievementSummary: { totalAchievementsUnlocked: 3 } })
  if (pathname === '/v2/player/stats') return ok({ statlistscollection: [{
    stats: titles.map(t => ({ titleid: t.titleId, name: 'MinutesPlayed', value: '480' })),
  }] })
  const match = pathname.match(/^\/v2\/achievements\/(player|x360)\/\d+\/(?:title\/)?(\d+)$/)
  if (!match) return null
  const game = xbox.find(t => t.titleId === match[2])
  return ok({ achievements: game ? achievements(game, match[1] === 'x360') : [] })
}
