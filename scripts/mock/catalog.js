const ra = require('./fixtures/ra.json')
const { ruby, taxi, sly, xbox } = require('./recent.js')
const steam = require('./fixtures/steam.json').map(earlier)
const psn = require('./fixtures/psn.json').map(earlier)

// Keep a day off between the current streak and older sample history.
function earlier(game, i) {
  const played = 6 + i
  const achievements = game.achievements.map(a => {
    if (a.days === null) return a
    return { ...a, days: a.days === 20 ? 21 : Math.max(played, a.days) }
  })
  return { ...game, played, achievements }
}

function extraRa(raId, title, console, icon, names) {
  return {
    source: 'ra', raId, title, console, played: 32, players: 12000, earned: 1, total: names.length,
    cover: 'https://media.retroachievements.org/Images/' + icon + '.png',
    achievements: names.map((Title, i) => ({
      ID: 900000 + raId * 2 + i, Title, Description: Title, DisplayOrder: i, Points: 10,
      BadgeName: '', NumAwarded: 3600, NumAwardedHardcore: 2100, days: i ? null : 32,
    })),
  }
}

function extraSteam(appId, title, names) {
  const base = 'https://cdn.akamai.steamstatic.com/steam/apps/' + appId
  return {
    source: 'steam', appId, title, played: 14, earned: 1, total: names.length, hours: 7,
    cover: base + '/library_600x900.jpg', art: base + '/header.jpg',
    achievements: names.map(([apiname, title], i) => ({
      apiname, title, description: title, globalPct: 80 - i * 40, badgeUrl: base + '/header.jpg', days: i ? null : 14,
    })),
  }
}

const date = days => new Date(Date.now() - days * 86400000).toISOString()
const seconds = days => Math.floor(Date.parse(date(days)) / 1000)
const raDate = days => date(days).slice(0, 19).replace('T', ' ')
const idOf = g => g.raId ?? g.appId ?? Number(g.trophySet.slice(4).replace('_', ''))

// The six recent games cover days 0–5. Continue the streak with the older library.
let day = 6
const games = ra.map(earlier).map((g, i) => ({
  ...g, hours: i ? 14 : 32, achievements: g.achievements.map(a => ({
    ...a, days: a.days !== null && day < 20 ? day++ : a.days,
  })),
}))

module.exports = {
  date, seconds, raDate, idOf, psn: [...psn, sly], xbox,
  ra: [
    ...games,
    ruby, taxi,
    extraRa(337, 'Donkey Kong Country', 'SNES', '113279', ['Jungle Hijinxs', 'Ropey Rampage']),
    extraRa(10113, 'The Legend of Zelda: Ocarina of Time', 'Nintendo 64', '095107', ['Kokiri Sword', 'Inside the Deku Tree']),
  ],
  steam: [
    ...steam,
    ...require('./fixtures/recent-steam.json'),
    extraSteam(400, 'Portal', [['PORTAL_GET_PORTALGUNS', 'Lab Rat'], ['PORTAL_BEAT_GAME', 'Heartbreaker']]),
    extraSteam(620, 'Portal 2', [['WAKE_UP', 'Wake Up Call'], ['BEAT_GAME', 'Lunacy']]),
  ],
}
