import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { AVATAR_MAX_BYTES } from '../../src/lib/avatarImage.ts'
import bcrypt from 'bcrypt'
import { PGlite } from '@electric-sql/pglite'
import { schema } from './schema.mjs'
import { seed } from './seed.mjs'
import { PSN_VERIFIED_JOINED, psnVerifiedFor } from '../../src/lib/vaultGate.ts'
import catalog from './catalog.js'
import manifest from './art/manifest.json' with { type: 'json' }
import accounts from './personas.js'
import { platformAvatars } from './platform-avatars.js'
import sly from './fixtures/psn-sly2.json' with { type: 'json' }

const db = new PGlite()
const folder = await mkdtemp(join(tmpdir(), 'mock-avatars-'))
try {
  assert.ok(await schema(db) >= 53)
  assert.equal(platformAvatars(join(folder, 'absent')).files.size, 0)
  const raPath = join(folder, 'platform-ra.webp')
  await writeFile(raPath, 'RIFF1234WEBP')
  const local = platformAvatars(folder)
  const raUrl = '/mock-avatars/platform-ra.webp'
  assert.equal(local.forUser('ra', 'ivanxmarine'), raUrl)
  assert.equal(local.files.get(raUrl), raPath)
  assert.equal(local.forUser('ra', 'amigo'), null)
  assert.equal(local.forUser('steam', 'ivanxmarine'), null)
  // Deliberately swapped extensions: the header decides the MIME type.
  await writeFile(join(folder, 'ivanxmarine.jpg'), Buffer.from('89504e470d0a1a0a', 'hex'))
  await writeFile(join(folder, 'spex_guy.webp'), Buffer.from('ffd8ff', 'hex'))
  await writeFile(join(folder, 'amigo.png'), 'RIFF1234WEBP')
  await writeFile(join(folder, 'nuevo.png'), '<svg/>')
  await writeFile(join(folder, 'vacio.jpg'), Buffer.alloc(AVATAR_MAX_BYTES + 1, Buffer.from('ffd8ff', 'hex')))
  await writeFile(join(folder, 'not_seeded.jpg'), Buffer.from('ffd8ff', 'hex'))
  await seed(db, pathToFileURL(folder + '/'))
  const { rows } = await db.query('SELECT * FROM users')
  const uploaded = (await db.query('SELECT user_id,mime FROM user_avatars')).rows
  assert.equal(uploaded.length, 3)
  const mime = { ivanxmarine: 'image/png', spex_guy: 'image/jpeg', amigo: 'image/webp' }
  assert.equal(rows.length, 13)
  assert.deepEqual(rows.filter(u => u.admin).map(u => u.username), ['ivanxmarine'])
  assert.equal(rows.filter(u => u.xboxxuid).length, 1)
  for (const p of accounts.personas) {
    const row = rows.find(u => u.username === p.username)
    if (mime[p.username]) {
      assert.equal(uploaded.find(a => a.user_id === row.id).mime, mime[p.username])
      assert.match(row.avatar, new RegExp('^/api/avatar/' + row.id + '-[0-9]+$'))
    } else assert.equal(row.avatar, null)
    assert.ok(row.email_verified_at)
    assert.ok(await bcrypt.compare(p.username === 'ivanxmarine' ? 'marine2001' : '1234', row.password))
    assert.equal(row.raid, p.key)
    assert.equal(row.steamid, p.steam)
    assert.equal(row.psnaccountid, p.psn)
    assert.equal(row.admin, !!p.xbox)
  }
  const count = async table => (await db.query('SELECT count(*)::int AS n FROM ' + table)).rows[0].n
  assert.equal(await count('psn_players'), 2)
  const title = [sly.game.title_id]
  const definition = await db.query(`SELECT title_id,service,name,icon_url,platform,defined,has_dlc,groups,languages
    FROM psn_games WHERE title_id = $1`, title)
  assert.deepEqual(definition.rows, [sly.game])
  const trophies = await db.query(`SELECT trophy_id,type,group_id,hidden,icon_url,rarity,texts
    FROM psn_trophies WHERE title_id = $1 ORDER BY trophy_id`, title)
  assert.equal(trophies.rows.length, 35)
  assert.deepEqual(trophies.rows, sly.trophies)
  const earned = await db.query(`SELECT trophy_id FROM psn_player_trophies
    WHERE title_id = $1 ORDER BY earned_at`, title)
  assert.deepEqual(earned.rows.map(t => t.trophy_id), [17, 1, 2, 19, 3, 4])
  assert.equal(await count('psn_player_trophies'), 82 + earned.rows.length + 8)
  const admin = rows.find(u => u.admin)
  const own = async sql => (await db.query(sql, [admin.id])).rows
  const follows = await own('SELECT followed_id FROM follows WHERE follower_id=$1')
  const followers = await own('SELECT follower_id FROM follows WHERE followed_id=$1')
  assert.ok(follows.length >= 6 && followers.length >= 4)
  assert.equal(follows.filter(f => followers.some(r => r.follower_id === f.followed_id)).length, 2)
  const groups = await own(`SELECT count(*)::int AS size FROM game_groups g JOIN game_group_items i ON i.group_id=g.id
    WHERE g.user_id=$1 GROUP BY g.id`)
  assert.ok(groups.length >= 4 && groups.some(g => g.size >= 6))
  const hidden = await own('SELECT source,game_id FROM hidden_games WHERE user_id=$1')
  assert.deepEqual(hidden, [{ source: 'steam', game_id: 413150 }])
  const scores = await own('SELECT source,game_id,completed,earned,total FROM score_games WHERE user_id=$1')
  const steam = scores.filter(g => g.source === 'steam' && Number(g.game_id) !== hidden[0].game_id)
  assert.ok(steam.length >= 15)
  assert.equal(steam.filter(g => g.completed).length, 1)
  assert.ok(steam.filter(g => !g.earned && g.total).length >= 3)
  assert.ok(steam.some(g => !g.total && !g.completed))
  assert.ok(catalog.ra.length >= 12 && catalog.ra.every(g => g.earned > 0))
  assert.equal(catalog.ra.filter(g => g.award === 'mastered' && g.earned === g.total).length, 1)
  assert.equal(catalog.ra.filter(g => g.award === 'beaten' && g.earned < g.total).length, 1)
  const periods = await db.query(`SELECT u.username, count(DISTINCT (p.kind,p.start))::int AS n
    FROM users u JOIN score_periods p ON p.user_id=u.id
    WHERE p.points > 0 AND ${psnVerifiedFor('p.source', 'p.user_id')} AND
      ((p.kind='w' AND p.start IN (date_trunc('week',now() AT TIME ZONE 'UTC')::date,date_trunc('week',now() AT TIME ZONE 'UTC')::date-7))
      OR (p.kind='m' AND p.start IN (date_trunc('month',now() AT TIME ZONE 'UTC')::date,(date_trunc('month',now() AT TIME ZONE 'UTC')-interval '1 month')::date)))
    GROUP BY u.id`)
  for (const name of ['ivanxmarine', 'amigo', ...accounts.rankingNames]) {
    assert.equal(periods.rows.find(r => r.username === name)?.n, 4, name)
  }
  assert.equal(await count('score_snapshots'), 10)
  const leaders = await db.query(`SELECT u.username, sum(g.points) AS points FROM users u
    JOIN score_games g ON g.user_id = u.id WHERE u.profile_public AND u.show_in_rankings
    AND ${PSN_VERIFIED_JOINED} AND g.account = CASE g.source WHEN 'ra' THEN u.rausername WHEN 'steam' THEN u.steamid END
    AND u.username NOT IN ('nuevo','ivanxmarine','vacio','fallos','amigo') GROUP BY u.id`)
  assert.equal(new Set(leaders.rows.map(r => r.points)).size, 8)
  assert.equal(await count('pinned_achievements'), 4)
  assert.ok(await count('score_games') > 10)
  const games = await db.query('SELECT game FROM psn_player_games WHERE account_id=$1', [admin.psnaccountid])
  assert.ok(games.rows.length >= 8)
  assert.ok(games.rows.some(({ game }) => game.pctWon === 100 && game.earned.platinum === 1))
  assert.ok(games.rows.some(({ game }) => !game.numAwarded && game.maxPossible && game.lastTrophyAt === null))
  for (const { game } of games.rows) {
    for (const url of [game.imageIcon, game.coverUrl, game.heroUrl]) assert.ok(manifest[url], url)
  }
  for (const { icon_url } of (await db.query('SELECT icon_url FROM psn_trophies')).rows) assert.ok(manifest[icon_url], icon_url)
  process.stdout.write(JSON.stringify(games.rows.map(r => r.game)))
} finally {
  await db.close()
  await rm(folder, { recursive: true })
}
