const { game, trophies } = require('./fixtures/psn-sly2.json')

// Only the player's history is fictional. Finish episodes one and two in order.
const unlocks = new Map([[17, 3], [1, 2.95], [2, 2], [19, 1.1], [3, 0.05], [4, 0]])
const sly = {
  source: 'psn', title: game.name, console: game.platform, trophySet: game.title_id,
  played: 0, hours: 7, earned: unlocks.size, total: trophies.length, cover: game.icon_url,
  definition: game,
  art: 'https://image.api.playstation.com/vulcan/ap/rnd/202412/1123/0f5eb2dc37dd5e7d3bd110806a22cb14e5ca23de9cc9fd8d.png',
  achievements: trophies.map(t => ({
    id: t.trophy_id, type: t.type, groupId: t.group_id, hidden: t.hidden,
    iconUrl: t.icon_url, rarity: t.rarity, texts: t.texts,
    days: unlocks.get(t.trophy_id) ?? null, earned: unlocks.has(t.trophy_id),
  })),
}

function retro(raId, title, console, icon, played, players, rows) {
  return {
    source: 'ra', raId, title, console, played, hours: 12, players, earned: 2, total: rows.length,
    cover: 'https://media.retroachievements.org/Images/' + icon + '.png',
    achievements: rows.map(([ID, Title, Description, Points, BadgeName, NumAwarded, NumAwardedHardcore], i) => ({
      ID, Title, Description, Points, BadgeName, NumAwarded, NumAwardedHardcore,
      DisplayOrder: i, TrueRatio: Points, Type: null, days: i < 2 ? played + 1 - i : null,
    })),
  }
}

const ruby = retro(790, 'Pokémon Ruby Version', 'Game Boy Advance', '104260', 2, 9328, [
  [31199, 'Just Heating Up', 'Win your first rival battle.', 1, '99653', 8696, 4824],
  [31200, 'You Aren\'t Half Bad', 'Beat your rival a second time.', 5, '101137', 4399, 2839],
  [31201, 'You Are Pretty Decent Actually', 'Win the third rival battle.', 5, '99655', 3197, 2242],
])
const taxi = retro(3399, 'Crazy Taxi', 'Dreamcast', '122047', 3, 20873, [
  [194606, 'First Passenger - Arcade', 'Complete a fare in Arcade mode.', 1, '216693', 19497, 6848],
  [195170, 'Ranking Professional - Arcade', 'Place in the top five under standard Arcade rules.', 10, '217616', 472, 289],
  [195173, 'Ranking Master - Arcade', 'Take first place under standard Arcade rules.', 10, '216925', 324, 196],
])

const xbox = [
  {
    titleId: String(0x454108e6), name: 'Skate 3', played: 5, devices: ['Xbox360'], mediaItemType: 'Xbox360Game',
    cover: 'https://store-images.s-microsoft.com/image/apps.18720.68005754082254855.39795a60-73cf-4461-87d9-7f112c30c43c.46888afa-996b-4016-b5b4-c2e0b78171e2',
    achievements: [
      ['Employee #1', 'Form a skate team.', 10, 6],
      ['Employee #2', 'Recruit a teammate in Career.', 10, 5],
      ['Sellout!', 'Wear a custom logo.', 20, null],
      ['Objectifier', 'Use three movable objects in one line.', 10, null],
      ['Mantastic Voyage', 'Chain three manuals together.', 10, null],
    ],
  },
  {
    titleId: '2043073184', name: 'Halo Infinite', played: 11, devices: ['XboxSeries'],
    cover: 'https://cdn.akamai.steamstatic.com/steam/apps/1240440/library_600x900.jpg',
    achievements: [['First Contact', 'Complete the first mission.', 10, 11], ['Seasoned player', 'Finish the campaign.', 20, null]],
  },
]
module.exports = { sly, ruby, taxi, xbox }
