/** @jest-environment node */
const { execFileSync, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const { tmpdir } = require('node:os')
const { avatarDir, missingAvatars } = require('./avatar-dir')
const path = require('node:path')
const preload = path.join(__dirname, 'fetch-preload.js')
const local = 'postgres://localhost:54329/postgres'

describe('mock avatar directory', () => {
  let root, folder, main, exec
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(tmpdir(), 'mock avatars-'))
    folder = path.join(root, 'local')
    main = path.join(root, 'scripts', 'mock', 'avatars')
    exec = jest.fn(() => `worktree ${root}\n\nworktree ${folder}\n`)
  })
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }))

  test('an explicit directory wins even when empty', () => {
    fs.mkdirSync(folder)
    fs.writeFileSync(path.join(folder, 'user.jpg'), '')
    expect(avatarDir({ env: { MOCK_AVATARS_DIR: root }, local: folder, exec })).toBe(root)
    expect(exec).not.toHaveBeenCalled()
  })

  test.each(['png', 'jpg', 'webp'])('a local .%s wins without Git', ext => {
    fs.mkdirSync(folder)
    fs.writeFileSync(path.join(folder, 'user.' + ext), '')
    expect(avatarDir({ env: {}, local: folder, exec })).toBe(folder)
    expect(exec).not.toHaveBeenCalled()
  })

  test('uses the first checkout when local entries are not images', () => {
    fs.mkdirSync(path.join(folder, 'directory.png'), { recursive: true })
    fs.writeFileSync(path.join(folder, 'notes.txt'), '')
    fs.mkdirSync(main, { recursive: true })
    fs.writeFileSync(path.join(main, 'platform-ra.webp'), '')
    expect(avatarDir({ env: {}, local: folder, exec })).toBe(main)
    expect(exec).toHaveBeenCalledWith('git', ['worktree', 'list', '--porcelain'],
      expect.objectContaining({ cwd: path.resolve(__dirname, '../..') }))
  })

  test('falls back to the local path when neither folder exists or Git fails', () => {
    expect(avatarDir({ env: {}, local: folder, exec })).toBe(folder)
    exec.mockImplementation(() => { throw new Error('no Git') })
    expect(avatarDir({ env: {}, local: folder, exec })).toBe(folder)
  })
})

test('missingAvatars names every persona and platform picture not in the folder', () => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'mock-avatars-'))
  for (const f of ['amigo.webp', 'platform-ra.png', 'platform-steam.webp', 'platform-psn.jpg']) fs.writeFileSync(path.join(dir, f), '')
  expect(missingAvatars(dir, ['amigo', 'nuevo', 'vacio'])).toEqual(['vacio', 'platform-xbox'])
  expect(missingAvatars(path.join(dir, 'none'), ['amigo'])).toEqual(['amigo', 'platform-ra', 'platform-steam', 'platform-psn', 'platform-xbox'])
  fs.rmSync(dir, { recursive: true })
})

test('the actual preload answers requests, including when Next wraps a Request object', () => {
  const result = execFileSync(process.execPath, ['-r', preload, '-e', `
    fetch(new Request('https://retroachievements.org/API/API_GetUserProfile.php?u=amigo'))
      .then(r => r.json()).then(data => console.log(data.User))
  `], { env: { ...process.env, DATABASE_URL: local, PREVIEW_DATABASE_URL: local } })
  expect(String(result)).toContain('amigo')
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
  const ra = await read('retroachievements.org/API/API_GetUserRecentlyPlayedGames.php?u=ivanxmarine')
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
  ['steam', 'api.steampowered.com/IPlayerService/GetOwnedGames/v1/', { response: { game_count: 16 } }],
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
        'http://127.0.0.1:3100/api/auth/steam',
        'http://127.0.0.1:3100/api/auth/steam?intent=link&next=/user',
        'http://127.0.0.1:3100/api/auth/steam/?intent=signin',
        'http://127.0.0.1:3100/api/auth/session',
        'http://127.0.0.1:3100/api/steam/icon?appid=' + Object.keys(manifest).find(u => u.endsWith('/library_600x900.jpg')).split('/apps/')[1].split('/')[0],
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
  expect((await fetch('https://retroachievements.org/API/API_GetUserProfile.php?y=key_fallos')).status).toBe(500)
  expect((await fetch('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?steamid=90000000000000004')).status).toBe(503)
  expect((await fetch('https://retroachievements.org/API/API_GetUserCompletedGames.php?u=vacio')).status).toBe(200)
  expect(await (await fetch('https://retroachievements.org/API/API_GetUserCompletedGames.php?y=key_vacio')).json()).toEqual([])
  const games = await fetch('https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?steamid=90000000000000003')
  expect(await games.json()).toMatchObject({ response: { game_count: 0, games: [] } })
  const twitch = await fetch('https://id.twitch.tv/oauth2/token')
  expect(await twitch.json()).toMatchObject({ access_token: 'mock' })
})

test('all catalog art is available offline within the size budget', () => {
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

test('the mock client gets only the ordered persona fields', () => {
  const { mockEnv, personas, rankingNames } = require('./personas.js')
  expect(mockEnv).toMatchObject({ NEXT_DIST_DIR: '.next-mock', NEXT_PUBLIC_MOCK: '1' })
  const rows = JSON.parse(mockEnv.NEXT_PUBLIC_MOCK_PERSONAS)
  expect(rows.map(p => p.username)).toEqual(['ivanxmarine', 'nuevo', 'vacio', 'fallos', 'amigo'])
  expect(rows.map(p => p.color)).toEqual(['warning', 'success', 'platinum', 'danger', 'psn-light'])
  for (const { username, color, label, password } of personas) {
    expect(label).toBeTruthy()
    if (rankingNames.includes(username)) continue
    expect(rows.find(p => p.username === username)).toEqual({ username, password, label, color, landing: username === 'nuevo' ? '/welcome' : '/' })
  }
})

test('manifest hosts serve local WebP bytes and return 404 for missing images', async () => {
  const send = jest.fn()
  const fetch = require('./network.js').mockFetch(send, jest.fn())
  const manifest = require('./art/manifest.json')
  for (const [host, url] of new Map(Object.keys(manifest).map(url => [new URL(url).hostname, url]))) {
    const response = await fetch(new Request(url))
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(Buffer.from(await response.arrayBuffer())).toEqual(require('node:fs').readFileSync(path.join(__dirname, 'art', manifest[url])))
    expect((await fetch('https://' + host + '/missing.png')).status).toBe(404)
  }
  expect(send).not.toHaveBeenCalled()
})

test('RA and Steam API art resolves through the same URLs as the app', async () => {
  const { raImageUrl, raBadgeUrl } = require('../../src/utils/raAssets')
  const { steamAssetUrl } = require('../../src/lib/steamAssets')
  const manifest = require('./art/manifest.json')
  const fetch = require('./network.js').mockFetch(jest.fn(), jest.fn())
  const read = async url => (await fetch('https://' + url)).json()
  const ra = action => read('retroachievements.org/API/API_Get' + action + '.php?u=ivanxmarine')
  const { Results } = await ra('UserCompletionProgress')
  for (const game of Results) {
    const detail = await read('retroachievements.org/API/API_GetGameInfoAndUserProgress.php?u=ivanxmarine&g=' + game.GameID)
    if (game.HighestAwardKind === 'mastered') {
      expect(detail.NumAwardedToUserHardcore).toBe(detail.NumAchievements)
      expect(Object.values(detail.Achievements).every(a => a.DateEarnedHardcore)).toBe(true)
    }
    for (const icon of [game.ImageIcon, detail.ImageBoxArt]) expect(manifest[raImageUrl(icon)]).toBeDefined()
    for (const a of Object.values(detail.Achievements)) expect(manifest[raBadgeUrl(a.BadgeName)]).toBeDefined()
  }
  const awards = await ra('UserAwards')
  expect(awards).toMatchObject({ MasteryAwardsCount: 1, BeatenHardcoreAwardsCount: 1 })
  for (const a of awards.VisibleUserAwards) expect(manifest[raImageUrl(a.ImageIcon)]).toBeDefined()
  const { response } = await read('api.steampowered.com/IPlayerService/GetOwnedGames/v1/?steamid=90000000000000002')
  for (const { appid } of response.games) {
    expect(manifest[steamAssetUrl(appid, 'cover')]).toBeDefined()
    const store = await read('store.steampowered.com/api/appdetails?appids=' + appid)
    expect(manifest[store[appid].data.header_image]).toBeDefined()
    const { game } = await read('api.steampowered.com/ISteamUserStats/GetSchemaForGame/v2/?appid=' + appid)
    for (const a of game.availableGameStats.achievements) {
      expect(manifest[a.icon]).toBeDefined()
      expect(manifest[a.icongray]).toBeDefined()
    }
  }
})

test.each(['SIGINT', 'SIGTERM', 'exit'])('Windows cleans up the Next tree once on %s', async event => {
  const { EventEmitter } = require('node:events')
  const { waitForNext } = require('./child.js')
  const child = Object.assign(new EventEmitter(), { pid: 123 })
  const runtime = Object.assign(new EventEmitter(), { platform: 'win32' })
  const taskkill = jest.fn(() => ({ status: 0 }))
  const result = waitForNext(child, runtime, taskkill)
  if (event !== 'exit') runtime.emit(event)
  child.emit('exit', 1)
  expect(await result).toBe(event === 'exit' ? 1 : 0)
  expect(taskkill).toHaveBeenCalledTimes(1)
  expect(taskkill).toHaveBeenCalledWith('taskkill', ['/PID', '123', '/T', '/F'], { windowsHide: true })
  expect(runtime.eventNames()).toEqual([])
})

test('Unix signals the whole Next process group', async () => {
  const { EventEmitter } = require('node:events')
  const { waitForNext } = require('./child.js')
  const child = Object.assign(new EventEmitter(), { pid: 123 })
  const runtime = Object.assign(new EventEmitter(), { platform: 'linux', kill: jest.fn() })
  const result = waitForNext(child, runtime)
  runtime.emit('SIGTERM')
  child.emit('exit', null)
  expect(await result).toBe(0)
  expect(runtime.kill).toHaveBeenCalledWith(-123, 'SIGTERM')
})

test('a Steam picture size that was not stored falls back to one stored for the same game', () => {
  const { artFile } = require('./art.js')
  const manifest = require('./art/manifest.json')
  const cover = Object.keys(manifest).find(url => /\/steam\/apps\/\d+\/library_600x900/.test(url))
  const app = /\/apps\/(\d+)\//.exec(cover)[1]
  expect(artFile(`https://cdn.akamai.steamstatic.com/steam/apps/${app}/capsule_unknown.jpg`)).toMatch(/\.webp$/)
  expect(artFile('https://cdn.akamai.steamstatic.com/steam/apps/999999999/header.jpg')).toBeNull()
})
