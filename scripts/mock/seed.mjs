import bcrypt from 'bcrypt'
import { createHmac } from 'node:crypto'
import catalog from './catalog.js'
import accounts from './personas.js'
import router from './platforms/ra.js'
import { avatars } from './avatars.mjs'
import platformAvatars from './platform-avatars.js'

const { ra, steam, psn, date, seconds, idOf } = catalog
const { secret, personas, rankingNames } = accounts
const BCRYPT_COST = 12 // src/utils/authValidation.ts
const json = JSON.stringify

async function addUser(db, p, hash) {
  const { username, key, steam, psn, xbox } = p
  const full = username === 'mock_completo'
  // Legacy plaintext key plus the comparison HMAC from src/lib/raKey.ts.
  const keyHash = key && createHmac('sha256', secret + ':ra-key:hash').update(key).digest('hex')
  const { rows } = await db.query(
    `INSERT INTO users (username,email,password,email_verified_at,admin,raid,raid_hash,rausername,"raUser",
       steamid,steamusername,psnaccountid,psnusername,psn_verified_at,xboxxuid,xboxgamertag,
       preferences,score_refreshed_at,created_at,last_seen_at)
     VALUES ($1,$2,$3,now(),$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,now(),$17,now()) RETURNING id`,
    [username, username + '@example.invalid', hash, !!xbox, key, keyHash, key && username,
      key && json(router.profile(username, username === 'mock_vacio')), steam, steam && username,
      psn, psn && username, full ? date(30) : null, xbox, xbox && 'MockCompleto',
      json(full ? { 'home-layout': 'cover', 'library-layout': 'cards' } : {}), date(username === 'mock_nuevo' ? 0 : 365)])
  return rows[0].id
}

function counts(trophies) {
  const result = { bronze: 0, silver: 0, gold: 0, platinum: 0 }
  for (const a of trophies) result[a.type]++
  return result
}

async function snapshot(db, p, games) {
  const summary = {
    onlineId: p.username, avatarUrl: platformAvatars.forUser('psn', p.username),
    aboutMe: '', isPlus: true, trophyLevel: games.length ? 128 : 1,
    tier: 1, levelProgress: 35, earned: counts(games.flatMap(g => g.achievements.filter(a => a.earned))),
  }
  await db.query(`INSERT INTO psn_players(account_id,summary,summary_at,profile_at,titles_at,enriched_at,year_at,state)
    VALUES ($1,$2,now(),now(),now(),now(),now(),'ok')`, [p.psn, json(summary)])
  for (const g of games) {
    const definition = g.definition
    const earned = g.achievements.filter(a => a.earned)
    const last = date(Math.min(...earned.map(a => a.days)))
    const game = {
      _source: 'psn', titleId: g.trophySet, id: idOf(g), title: g.title, consoleName: g.console,
      service: definition?.service ?? (g.console === 'PS5' ? 'trophy2' : 'trophy'),
      earned: counts(earned), defined: definition?.defined ?? counts(g.achievements),
      maxPossible: g.total, numAwarded: g.earned, pctWon: Math.round(100 * g.earned / g.total),
      imageIcon: g.cover, coverUrl: g.cover, heroUrl: g.art, lastPlayed: date(g.played), lastTrophyAt: last,
      hasDlc: definition?.has_dlc ?? false, playtimeMinutes: g.hours * 60, playedAs: [g.trophySet], playCount: 34,
      conceptId: null, collection: null,
    }
    await db.query(`INSERT INTO psn_games(title_id,service,name,icon_url,platform,defined,has_dlc,groups,languages)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [g.trophySet, game.service, g.title, g.cover, g.console,
      json(game.defined), game.hasDlc, json(definition?.groups ?? {}), definition?.languages ?? Object.keys(g.achievements[0].texts)])
    await db.query(`INSERT INTO psn_player_games(account_id,title_id,game,last_trophy_at,trophies_at,completed_at)
      VALUES ($1,$2,$3,$4,$4,$5)`, [p.psn, g.trophySet, json(game), last, g.earned === g.total ? last : null])
    for (const a of g.achievements) {
      await db.query(`INSERT INTO psn_trophies(title_id,trophy_id,type,group_id,hidden,icon_url,rarity,texts)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [g.trophySet, a.id, a.type, a.groupId, a.hidden, a.iconUrl, a.rarity, json(a.texts)])
      if (a.earned) await db.query('INSERT INTO psn_player_trophies VALUES ($1,$2,$3,$4)', [p.psn, g.trophySet, a.id, date(a.days)])
    }
  }
}

async function activity(db, id, p, games) {
  for (const g of games) {
    const account = g.raId ? p.username : p[g.source]
    const earned = g.achievements.filter(a => a.days !== null)
    const unlocks = earned.map(a => [seconds(a.days), p.psn ? 20 : 15])
    await db.query(`INSERT INTO score_games(user_id,source,game_id,account,title,points,earned,total,completed,unlocks,rules_version)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$7::int=$8::int,$9,4)`,
    [id, g.source, idOf(g), account, g.title, unlocks.reduce((sum, u) => sum + u[1], 0), earned.length, g.total, json(unlocks)])
    if (g.hours) await db.query(`INSERT INTO playtime_days(user_id,source,game_key,day,minutes)
      SELECT $1,$2,$3,current_date - d - $5::int,($4::int * (20-d) / 20) FROM generate_series(0,19) d`,
    [id, g.source, String(g.appId ?? g.trophySet ?? g.raId), g.hours * 60, g.played])
    if (g.appId) {
      await db.query('INSERT INTO steam_playtime VALUES ($1,$2,$3,$4,$5)', [id, p.steam, g.appId, g.hours * 60, date(g.played)])
      for (const a of earned) await db.query('INSERT INTO steam_unlocks VALUES ($1,$2,$3,$4,$5)', [id, p.steam, g.appId, a.apiname, date(a.days)])
    }
  }
  await periods(db, id)
}

async function periods(db, id) {
  await db.query(`INSERT INTO score_periods
    SELECT user_id,source,left(period,1),date_trunc(period,now())::date,sum((x->>1)::int)
    FROM score_games CROSS JOIN jsonb_array_elements(unlocks) x CROSS JOIN unnest(ARRAY['week','month']) period
    WHERE user_id = $1 AND to_timestamp((x->>0)::bigint) >= date_trunc(period,now())
    GROUP BY user_id,source,period`, [id])
}

async function leaderboard(db, id, p, index) {
  const games = [...(p.key ? ra : []), ...(p.steam ? steam : [])]
  let total = 0
  for (const [i, g] of games.entries()) {
    const points = 125 + 87 * index + 46 * i
    total += points
    const unlocks = [[seconds(0), 25 + index], [seconds(9), points - 25 - index]]
    await db.query(`INSERT INTO score_games(user_id,source,game_id,account,title,points,earned,total,completed,unlocks,rules_version)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,4)`,
    [id, g.source, idOf(g), g.raId ? p.username : p.steam, g.title, points, g.earned, g.total, g.earned === g.total, json(unlocks)])
  }
  await periods(db, id)
  // Keep the mock leaderboard totals stable when a player signs in.
  await db.query(`INSERT INTO steam_cache(cache_key,user_id,cache_data,expires_at)
    VALUES ($1,$2,$3,now() + interval '1 day')`, ['score:fill:' + id, id,
    json({ complete: true, running: false, points: total, updatedAt: date(0), platforms: {} })])
}

async function library(db, id) {
  const skate = catalog.xbox[0]
  await db.query(`INSERT INTO pinned_games(user_id,game_id,source,position) VALUES ($1,$2,'xbox',3)`, [id, skate.titleId])
  const [name, description, gamerscore] = skate.achievements[2]
  await db.query(`INSERT INTO pinned_achievements(user_id,game_id,source,position,game_title,xbox_achievement_id,snapshot)
    VALUES ($1,$2,'xbox',3,$3,'3',$4)`, [id, skate.titleId, skate.name,
    json({ id: '3', name, description, gamerscore, iconUrl: skate.cover, unlocked: false, unlockedAt: null, secret: false, rarity: null, rarityCategory: null })])
  for (const [position, g] of [ra[0], steam[0], psn[1]].entries()) {
    await db.query('INSERT INTO pinned_games(user_id,game_id,source,position) VALUES ($1,$2,$3,$4)', [id, idOf(g), g.source, position])
    const a = g.achievements.find(a => a.days === null)
    await db.query(`INSERT INTO pinned_achievements(user_id,game_id,source,position,game_title,achievement_id,steam_apiname,psn_trophy_id,snapshot,num_distinct_players)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id, idOf(g), g.source, position, g.title, a.ID ?? null, a.apiname ?? null, g.trophySet ? a.id : null, json(a), g.players ?? 0])
    const won = g.achievements.find(a => a.days !== null)
    await db.query(`INSERT INTO showcase_achievements(user_id,source,game_id,achievement_key,game_title,title,description,badge,earned_at,position)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id, g.source, idOf(g), String(won.ID ?? won.id), g.title, won.Title ?? won.title ?? won.name,
      won.Description ?? won.description ?? won.detail, won.badgeUrl ?? won.iconUrl ?? 'https://media.retroachievements.org/Badge/' + won.BadgeName + '.png', date(won.days), position])
  }
  for (const [title, visible, games] of [['Weekend picks', true, [ra[0], steam[0], psn[1]]], ['Hall of fame', false, [steam[2], psn[0]]]]) {
    const { rows } = await db.query('INSERT INTO game_groups(user_id,title,is_public) VALUES ($1,$2,$3) RETURNING id', [id, title, visible])
    for (const [i, g] of games.entries()) await db.query(`INSERT INTO game_group_items
      (group_id,game_id,source,title,image_icon,console_name,pct_won,num_awarded,max_possible,position)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [rows[0].id, idOf(g), g.source, g.title, g.raId ? new URL(g.cover).pathname : g.cover, g.console ?? 'Steam', g.earned / g.total, g.earned, g.total, i])
  }
}

export async function seed(db, avatarDir) {
  const hash = await bcrypt.hash(personas[0].password, BCRYPT_COST)
  const ids = {}
  for (const p of personas) {
    const id = await addUser(db, p, hash)
    ids[p.username] = id
    if (p.username === 'mock_completo') {
      await snapshot(db, p, psn)
      await activity(db, id, p, [...ra, ...steam, ...psn])
      await library(db, id)
    }
    if (p.username === 'mock_amigo') await activity(db, id, p, [...ra, ...steam])
    if (p.username === 'mock_vacio') await snapshot(db, p, [])
    const rank = rankingNames.indexOf(p.username)
    if (rank >= 0) await leaderboard(db, id, p, rank)
  }
  for (const name of ['mock_amigo', ...rankingNames.slice(0, 2)]) {
    await db.query('INSERT INTO follows(follower_id,followed_id) VALUES ($1,$2)', [ids.mock_completo, ids[name]])
  }
  await avatars(db, ids, avatarDir)
}
