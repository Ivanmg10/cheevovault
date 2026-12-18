/** @jest-environment node */
const { execFileSync, spawnSync } = require('node:child_process')
const path = require('node:path')
const preload = path.join(__dirname, 'fetch-preload.js')
const local = 'postgres://localhost:54329/postgres'

test('the actual preload answers requests, including when Next wraps a Request object', () => {
  const result = execFileSync(process.execPath, ['-r', preload, '-e', `
    fetch(new Request('https://retroachievements.org/API/API_GetUserProfile.php?u=mock_amigo'))
      .then(r => r.json()).then(data => console.log(data.User))
  `], { env: { ...process.env, DATABASE_URL: local, PREVIEW_DATABASE_URL: local } })
  expect(String(result)).toContain('mock_amigo')
})

test.each(['DATABASE_URL', 'PREVIEW_DATABASE_URL'])('refuses remote %s before startup', key => {
  const result = spawnSync(process.execPath, ['-r', preload, '-e', ''], {
    env: { ...process.env, DATABASE_URL: local, PREVIEW_DATABASE_URL: local, [key]: 'postgres://real.invalid/db' },
  })
  expect(result.status).toBe(1)
  expect(String(result.stderr)).toContain(key)
})

test('fresh schema, credentials, avatars and the six most recent games in the real feed', async () => {
  const psn = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'verify.mjs')], { encoding: 'utf8' }))
  const { mergeRecentFeeds } = require('../../src/utils/steamFeed')
  const { toSteamGameProgress } = require('../../src/utils/steamMappers')
  const { toXboxGame, merge360Achievements } = require('../../src/utils/xboxMappers')
  const fetch = require('./network.js').mockFetch(jest.fn(), jest.fn())
  const read = async url => (await fetch('https://' + url)).json()
  const ra = await read('retroachievements.org/API/API_GetUserRecentlyPlayedGames.php?u=mock_completo')
  const steam = await read('api.steampowered.com/IPlayerService/GetOwnedGames/v1/?steamid=90000000000000002')
  const xbox = await read('api.xbl.io/v2/titles/9000000000000006')
  const feed = mergeRecentFeeds(ra, steam.response.games.map(toSteamGameProgress), 6, psn, xbox.content.titles.map(toXboxGame))
  expect(feed.map(item => item.game.Title ?? item.game.title)).toEqual([
    'Sly 2: Band of Thieves', 'Star Wars: Knights of the Old Republic II – The Sith Lords',
    'Pokémon Ruby Version', 'Crazy Taxi', 'Age of Empires II: Definitive Edition', 'Skate 3',
  ])
  expect(feed[5].game.is360).toBe(true)
  const list = async path => (await read('api.xbl.io/v2/achievements/' + path + '/9000000000000006/title/' + feed[5].game.titleId)).content.achievements
  const achievements = merge360Achievements(await list('player'), await list('x360'))
  expect(achievements.filter(a => a.unlockedAt)).toHaveLength(2)
}, 60000)

const endpoints = [
  ['ra', 'retroachievements.org/API/API_GetUserCompletedGames.php', [expect.objectContaining({ GameID: 576 })]],
  ['steam', 'api.steampowered.com/IPlayerService/GetOwnedGames/v1/', { response: { game_count: 7 } }],
  ['xbox', 'api.xbl.io/v2/titles/123', { content: { titles: expect.any(Array) } }],
  ['igdb', 'api.igdb.com/v4/games', [expect.objectContaining({ name: expect.any(String) })]],
]
test.each(endpoints)('%s routes through fetch and rejects unknown paths', async (name, endpoint, expected) => {
  const router = require('./platforms/' + name + '.js')
  const url = new URL('https://' + endpoint)
  const fetch = require('./network.js').mockFetch(jest.fn(), jest.fn())
  const data = await (await fetch(url)).json()
  if (Array.isArray(expected)) expect(data).toEqual(expect.arrayContaining(expected))
  else expect(data).toMatchObject(expected)
  expect(router(new URL('/unknown', url))).toBeNull()
})

test('routeArt blocks the Steam sign-in redirect and serves Steam icons locally', () => {
  const result = execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { routeArt } from './playwright-art.mjs'
    import manifest from './art/manifest.json' with { type: 'json' }
    await routeArt({ route: async (_, handle) => {
      for (const url of [
        'http://localhost:3100/api/auth/steam',
        'http://127.0.0.1:3100/api/auth/steam?intent=link&next=/user',
        'http://localhost:3100/api/auth/steam/?intent=signin',
        'http://localhost:3100/api/auth/session',
        'http://localhost:3100/api/steam/icon?appid=' + Object.keys(manifest).find(u => u.endsWith('/library_600x900.jpg')).split('/apps/')[1].split('/')[0],
      ]) {
        console.log(await handle({
          request: () => ({ url: () => url }),
          abort: reason => reason,
          continue: () => 'continue',
          fulfill: () => 'fulfill',
        }))
      }
    } })
  `], { cwd: __dirname, encoding: 'utf8' })
  expect(result.trim().split(/\s+/)).toEqual([...Array(3).fill('blockedbyclient'), 'continue', 'fulfill'])
})

test('RA recent achievements respect the minutes window and count', async () => {
  const router = require('./platforms/ra.js')
  const recent = query => router(new URL('https://retroachievements.org/API/API_GetUserRecentAchievements.php?' + query)).json()
  // The latest Ruby unlock is two days old, the next one three days old.
  expect(await recent('')).toEqual([])
  expect(await recent('m=2879')).toEqual([])
  expect(await recent('m=2880')).toEqual([expect.objectContaining({ AchievementID: 31200 })])
  expect((await recent('m=4320')).length).toBeGreaterThan(1)
  expect(await recent('m=4320&c=1')).toEqual([expect.objectContaining({ AchievementID: 31200 })])
})

test('local requests pass and external requests fail closed', async () => {
  const send = jest.fn(() => 'local')
  const log = jest.fn()
  const fetch = require('./network.js').mockFetch(send, log)
  for (const host of ['localhost', '127.0.0.1']) expect(await fetch('http://' + host)).toBe('local')
  for (const host of ['id.sonyentertainmentnetwork.com', 'a.playstation.net', 'store.playstation.com', 'api.resend.com', 'api.telegram.org', 'unknown.invalid']) {
    await expect(fetch('https://' + host + '/path?secret')).rejects.toThrow(new TypeError('mock: blocked ' + host))
    expect(log).toHaveBeenLastCalledWith('[mock] blocked ' + host + '/path')
  }
  expect(send).toHaveBeenCalledTimes(2)
  expect(log).toHaveBeenCalledTimes(6)
})

test('failures are scoped to the broken account', async () => {
  const fetch = require('./network.js').mockFetch(jest.fn(), jest.fn())
  expect((await fetch('https://retroachievements.org/API/API_GetUserProfile.php?y=key_mock_fallos')).status).toBe(500)
  expect((await fetch('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?steamid=90000000000000004')).status).toBe(503)
  expect((await fetch('https://retroachievements.org/API/API_GetUserCompletedGames.php?u=mock_vacio')).status).toBe(200)
  expect(await (await fetch('https://retroachievements.org/API/API_GetUserCompletedGames.php?y=key_mock_vacio')).json()).toEqual([])
  const games = await fetch('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?steamid=90000000000000003')
  expect(await games.json()).toMatchObject({ response: { game_count: 0, games: [] } })
  const twitch = await fetch('https://id.twitch.tv/oauth2/token')
  expect(await twitch.json()).toMatchObject({ access_token: 'mock' })
})

test('all catalog art is available offline within the size budget', () => {
  const fs = require('node:fs')
  const catalog = require('./catalog.js')
  const manifest = require('./art/manifest.json')
  const dir = path.join(__dirname, 'art')
  const files = fs.readdirSync(dir)
  expect(new Set(files)).toEqual(new Set(['manifest.json', ...Object.values(manifest)]))
  expect(files.reduce((sum, file) => sum + fs.statSync(path.join(dir, file)).size, 0)).toBeLessThan(6000000) // fixtures plus the sign-in art wall, about 5.5 MB
  for (const title of catalog.xbox) expect(files).toContain(manifest[title.cover])
  for (const game of [...catalog.ra, ...catalog.steam, ...catalog.psn]) {
    const badges = game.achievements.map(a => a.iconUrl ?? a.badgeUrl ??
      (a.BadgeName && 'https://media.retroachievements.org/Badge/' + a.BadgeName + '.png'))
    for (const url of [game.cover, game.art, ...badges].filter(Boolean)) {
      expect(files).toContain(manifest[url])
    }
  }
})
