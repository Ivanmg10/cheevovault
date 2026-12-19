const ra = require('./fixtures/ra.json')
const { raImageUrl } = require('../../src/utils/raAssets.ts')
const { steamAssetUrl } = require('../../src/lib/steamAssets.ts')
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

function extraRa(raId, title, console, icon, names, earned = 1, award = null) {
  const played = 32 + raId % 12
  return {
    source: 'ra', raId, title, console, played, hours: 2 * earned, players: 12000, earned, total: names.length, award,
    cover: raImageUrl('/Images/' + icon + '.png'),
    achievements: names.map((Title, i) => ({
      ID: 900000 + raId * 10 + i, Title, Description: Title, DisplayOrder: i, Points: 5 * (i + 1),
      BadgeName: ra[0].achievements[(raId + i) % ra[0].achievements.length].BadgeName,
      NumAwarded: 6000 - i * 900, NumAwardedHardcore: 4200 - i * 700, days: i < earned ? played + earned - 1 - i : null,
    })),
  }
}

function extraSteam(appId, title, names, earned = 1) {
  const cover = steamAssetUrl(appId, 'cover')
  const art = [400, 620].includes(appId) ? steamAssetUrl(appId, 'header') : cover
  const played = 21 + appId % 29
  return {
    source: 'steam', appId, title, played, earned, total: names.length, hours: names.length ? earned * 7 : 12, cover, art,
    achievements: names.map((entry, i) => {
      const [apiname, title] = Array.isArray(entry) ? entry : ['ACH_' + i, entry]
      return { apiname, title, description: title, globalPct: 85 - i * 16, badgeUrl: art, days: i < earned ? played + earned - 1 - i : null }
    }),
  }
}

function extraPsn(trophySet, appId, title, earned, names) {
  const cover = steamAssetUrl(appId, 'cover')
  const played = 12 + appId % 23
  return {
    source: 'psn', trophySet, title, console: 'PS4', played, hours: earned * 5, earned, total: names.length, cover, art: cover,
    achievements: names.map((name, id) => ({
      id, name, detail: name, type: ['bronze', 'silver', 'gold', 'platinum'][id], groupId: 'default',
      hidden: false, iconUrl: cover, rarity: [76, 44, 21, 6][id], texts: { 'en-US': [name, name] },
      earned: id < earned, days: id < earned ? played + earned - 1 - id : null,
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
  date, seconds, raDate, idOf, xbox,
  psn: [
    ...psn, sly,
    extraPsn('NPWR99001_00', 374320, 'Dark Souls III', 2, ['Iudex Gundyr', 'Abyss Watchers', 'Link the Flame', 'The Dark Soul']),
    extraPsn('NPWR99002_00', 814380, 'Sekiro: Shadows Die Twice', 0, ['Shinobi Prosthetic', 'Genichiro', 'Immortal Severance', 'Sekiro']),
    extraPsn('NPWR99003_00', 292030, 'The Witcher 3: Wild Hunt', 3, ['Lilac and Gooseberries', 'Family Matters', 'The Wild Hunt', 'The Limits of the Possible']),
    extraPsn('NPWR99004_00', 205100, 'Dishonored', 1, ['Dishonored', 'High Overseer', 'Clean Hands', 'Platinum Blades']),
    extraPsn('NPWR99005_00', 418370, 'Resident Evil 7 Biohazard', 2, ['Into the House', 'The Basement', 'End of the Night', 'Biosplattered']),
  ],
  ra: [
    ...games,
    ruby, taxi,
    extraRa(91001, 'Pikmin', 'GameCube', '097988', ['First Sprout', 'Yellow Onion', 'Ship Rebuilt'], 3, 'mastered'),
    extraRa(91002, 'Metroid Prime', 'GameCube', '117057', ['Morph Ball', 'Phazon Suit', 'Impact Crater', 'All Scans'], 3, 'beaten'),
    extraRa(91003, 'F-Zero GX', 'GameCube', '081531', ['Mute City', 'Ruby Cup', 'Grand Prix'], 2),
    extraRa(91004, 'Sonic Advance', 'Game Boy Advance', '044233', ['Neo Green Hill', 'Secret Base', 'Casino Paradise', 'Cosmic Angel']),
    extraRa(91005, 'Golden Sun', 'Game Boy Advance', '160957', ['Vale', 'Mercury Lighthouse', 'Venus Lighthouse']),
    extraRa(91006, 'Mega Man Zero', 'Game Boy Advance', '025922', ['Awakening', 'Resistance Base', 'Factory', 'Neo Arcadia', 'S Rank'], 2),
    extraRa(337, 'Donkey Kong Country', 'SNES', '113279', ['Jungle Hijinxs', 'Ropey Rampage']),
    extraRa(10113, 'The Legend of Zelda: Ocarina of Time', 'Nintendo 64', '095107', ['Kokiri Sword', 'Inside the Deku Tree']),
  ],
  steam: [
    ...steam,
    ...require('./fixtures/recent-steam.json'),
    extraSteam(70, 'Half-Life', [], 0),
    extraSteam(220, 'Half-Life 2', ['Red Letter Day', 'Water Hazard', 'Ravenholm', 'Citadel'], 3),
    extraSteam(2379780, 'Balatro', ['Ante Up', 'Big Hands', 'Heads Up'], 0),
    extraSteam(504230, 'Celeste', ['Forsaken City', 'Old Site', 'The Summit'], 2),
    extraSteam(1091500, 'Cyberpunk 2077', ['The Fool', 'The World'], 0),
    extraSteam(1245620, 'Elden Ring', ['Margit', 'Godrick', 'Rennala', 'Radahn', 'Elden Lord'], 4),
    extraSteam(1145360, 'Hades', ['Tartarus', 'Asphodel', 'Elysium', 'Escape'], 2),
    extraSteam(646570, 'Slay the Spire', ['The Guardian', 'The Champion', 'Awakened One'], 0),
    extraSteam(413150, 'Stardew Valley', ['Greenhorn', 'Cowpoke', 'Homesteader', 'Millionaire']),
    extraSteam(400, 'Portal', [['PORTAL_GET_PORTALGUNS', 'Lab Rat'], ['PORTAL_BEAT_GAME', 'Heartbreaker']]),
    extraSteam(620, 'Portal 2', [['WAKE_UP', 'Wake Up Call'], ['BEAT_GAME', 'Lunacy']]),
  ],
}
