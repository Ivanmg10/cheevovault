const { steam, seconds } = require('../catalog.js')
const { personas } = require('../personas.js')
const { forUser } = require('../platform-avatars.js')

function player(steamid) {
  const user = personas.find(u => u.steam === steamid)
  const avatar = forUser('steam', user?.username)
  return {
    steamid, personaname: user?.username ?? personas[0].username,
    communityvisibilitystate: 3, profilestate: 1, personastate: 1,
    ...(avatar ? { avatar, avatarmedium: avatar, avatarfull: avatar } : { avatarfull: steam[0].cover }),
  }
}

const response = data => Response.json({ response: data })
const earned = a => a.days !== null
const owned = steam.map(g => ({
  appid: g.appId, name: g.title, has_community_visible_stats: g.total > 0,
  playtime_forever: g.hours * 60, playtime_2weeks: (g.recentHours ?? 0) * 60,
  rtime_last_played: g.hours ? seconds(g.played) : 0, img_icon_url: '',
})).sort((a, b) => b.rtime_last_played - a.rtime_last_played)

module.exports = function steamRouter({ hostname, pathname, searchParams: q }) {
  const path = pathname.replace(/\/$/, '')
  if (hostname === 'api.steamcmd.net') {
    const id = path.match(/^\/v1\/info\/(\d+)$/)?.[1]
    return id ? Response.json({ data: { [id]: { common: {} } } }) : null
  }
  if (hostname === 'store.steampowered.com') {
    if (path !== '/api/appdetails') return null
    const id = q.get('appids')
    const game = steam.find(g => g.appId === Number(id))
    return Response.json({ [id]: game ? { success: true, data: {
      name: game.title, steam_appid: game.appId, header_image: game.art,
      achievements: { total: game.total }, screenshots: [], genres: [],
    } } : { success: false } })
  }
  const input = JSON.parse(q.get('input_json') || '{}')
  const id = q.get('steamid') ?? q.get('steamids') ?? input.steamid
  const p = personas.find(p => p.steam && p.steam === id) ?? personas[0]
  const empty = p.username === 'vacio'
  const game = steam.find(g => g.appId === Number(q.get('appid') ?? q.get('gameid')))
  const list = game?.achievements ?? []
  const routes = {
    '/ISteamUser/GetPlayerSummaries/v2': () => response({
      players: (id ?? p.steam).split(',').map(player),
    }),
    '/IPlayerService/GetOwnedGames/v1': () => response({ games: empty ? [] : owned, game_count: empty ? 0 : owned.length }),
    '/IPlayerService/GetRecentlyPlayedGames/v1': () => response({ games: empty ? [] : owned.slice(0, 3), total_count: empty ? 0 : 3 }),
    '/IPlayerService/GetTopAchievementsForGames/v1': () => response({
      games: empty ? [] : steam.filter(g => !input.appids || input.appids.includes(g.appId)).map(g => ({
        appid: g.appId, total_achievements: g.total, achievements: g.achievements.filter(earned).map(a => ({ name: a.apiname })),
      })),
    }),
    '/ISteamUserStats/GetPlayerAchievements/v1': () => Response.json({ playerstats: {
      steamID: p.steam, gameName: game?.title, success: true,
      achievements: empty ? [] : list.map(a => ({
        apiname: a.apiname, achieved: Number(earned(a)), unlocktime: earned(a) ? seconds(a.days) : 0,
        name: a.title, description: a.description,
      })),
    } }),
    '/ISteamUserStats/GetSchemaForGame/v2': () => Response.json({ game: { gameName: game?.title, availableGameStats: {
      achievements: list.map(a => ({
        name: a.apiname, displayName: a.title, description: a.description, hidden: Number(!!a.hidden),
        icon: a.badgeUrl, icongray: a.badgeUrl,
      })),
    } } }),
    '/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2': () => Response.json({
      achievementpercentages: { achievements: list.map(a => ({ name: a.apiname, percent: a.globalPct })) },
    }),
    '/IPlayerService/GetSteamLevel/v1': () => response({ player_level: 27 }),
    '/ISteamUser/ResolveVanityURL/v1': () => response({ steamid: p.steam, success: 1 }),
  }
  if (!Object.hasOwn(routes, path)) return null
  return p.username === 'fallos' ? Response.json({}, { status: 503 }) : routes[path]()
}
