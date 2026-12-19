import { psnVerifiedFor, PSN_VERIFIED_JOINED } from '../../src/lib/vaultGate.ts'
import { RULES_VERSION, scoreGame } from '../../src/utils/vaultScore.ts'
import { raScoreInputs, steamScoreInputs, psnScoreInputs } from '../../src/utils/vaultScoreInputs.ts'
import { psnBaseCompletedAt, latestFullSetCompletedAt } from '../../src/utils/completionDates.ts'
import { raBadgeUrl } from '../../src/utils/raAssets.ts'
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

async function addUser(db, p) {
  const { username, key, steam, psn, xbox } = p
  const full = username === 'ivanxmarine'
  // Legacy plaintext key plus the comparison HMAC from src/lib/raKey.ts.
  const keyHash = key && createHmac('sha256', secret + ':ra-key:hash').update(key).digest('hex')
  const { rows } = await db.query(
    `INSERT INTO users (username,email,password,email_verified_at,admin,raid,raid_hash,rausername,"raUser",
       steamid,steamusername,psnaccountid,psnusername,psn_verified_at,xboxxuid,xboxgamertag,
       preferences,score_refreshed_at,created_at,last_seen_at)
     VALUES ($1,$2,$3,now(),$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,now(),$17,now()) RETURNING id`,
    [username, username + '@example.invalid', await bcrypt.hash(p.password, BCRYPT_COST), !!xbox, key, keyHash, key && username,
      key && json(router.profile(username, username === 'vacio')), steam, steam && username,
      psn, psn && username, full ? date(30) : null, xbox, xbox && 'IvanxMarine',
      json(full ? { 'home-layout': 'classic', 'library-layout': 'cards' } : {}), date(username === 'nuevo' ? 0 : 365)])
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
    const last = earned.length ? date(Math.min(...earned.map(a => a.days))) : null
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

function score(g) {
  const earnedAt = a => a.days === null ? null : date(a.days)
  if (g.raId) {
    const list = g.achievements.map(a => ({ ...a, DateEarnedHardcore: earnedAt(a) }))
    return scoreGame(raScoreInputs(list, g.players), g.players, g.award === 'mastered' ? date(g.played) : null)
  }
  if (g.appId) {
    const list = g.achievements.map(a => ({ ...a, achieved: Number(a.days !== null), unlocktime: a.days === null ? 0 : seconds(a.days) }))
    const inputs = steamScoreInputs(list, new Map(list.map(a => [a.apiname, a.globalPct])))
    return scoreGame(inputs, undefined, latestFullSetCompletedAt(inputs))
  }
  const trophies = g.achievements.map(a => ({ ...a, earnedAt: earnedAt(a) }))
  return scoreGame(psnScoreInputs(trophies), undefined, psnBaseCompletedAt(trophies))
}

async function addScore(db, id, p, g) {
  const result = score(g)
  const account = g.raId ? p.username : p[g.source]
  await db.query(`INSERT INTO score_games(user_id,source,game_id,account,title,points,earned,total,completed,unlocks,rules_version)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
  [id, g.source, idOf(g), account, g.title, result.points, result.earned, result.total, result.completed, json(result.unlocks), RULES_VERSION])
  return result.points
}

async function activity(db, id, p, games) {
  for (const g of games) {
    const earned = g.achievements.filter(a => a.days !== null)
    await addScore(db, id, p, g)
    if (g.hours) await db.query(`INSERT INTO playtime_days(user_id,source,game_key,day,minutes)
      SELECT $1,$2,$3,current_date - d - $5::int,($4::int * (20-d) / 20) FROM generate_series(0,19) d`,
    [id, g.source, String(g.appId ?? g.trophySet ?? g.raId), g.hours * 60, g.played])
    if (g.appId) {
      await db.query('INSERT INTO steam_playtime VALUES ($1,$2,$3,$4,$5)', [id, p.steam, g.appId, g.hours * 60, date(g.played)])
      for (const a of earned) await db.query('INSERT INTO steam_unlocks VALUES ($1,$2,$3,$4,$5)', [id, p.steam, g.appId, a.apiname, date(a.days)])
    }
  }
}

// Derive both calendars from the same UTC unlocks, including at a year boundary.
async function periods(db) {
  await db.exec(`INSERT INTO score_periods
    SELECT g.user_id,g.source,left(period,1),date_trunc(period,to_timestamp((x->>0)::bigint) AT TIME ZONE 'UTC')::date AS start,
      sum((x->>1)::int)
    FROM score_games g JOIN users u ON u.id=g.user_id CROSS JOIN jsonb_array_elements(unlocks) x CROSS JOIN unnest(ARRAY['week','month']) period
    LEFT JOIN hidden_games h ON h.user_id=g.user_id AND h.source=g.source AND h.game_id=g.game_id
    WHERE h.user_id IS NULL AND ${PSN_VERIFIED_JOINED} AND (x->>0)::bigint > 0
    GROUP BY g.user_id,g.source,period,start`)
  await db.exec(`INSERT INTO score_snapshots
    SELECT user_id,date_trunc('week',now() AT TIME ZONE 'UTC')::date,rank() OVER (ORDER BY sum(points) DESC),sum(points)
    FROM score_periods WHERE kind='w' AND ${psnVerifiedFor('source', 'user_id')}
      AND start < date_trunc('week',now() AT TIME ZONE 'UTC')::date
    GROUP BY user_id`)
}

async function leaderboard(db, id, p, index) {
  const now = new Date()
  const previousMonth = Math.floor((now.getTime() - Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)) / 86400000)
  const games = [...(p.key ? ra : []), ...(p.steam ? steam : [])]
  let total = 0
  for (const [i, g] of games.entries()) {
    const achievements = g.achievements.map((a, j) => {
      const earned = j < Math.ceil(g.total * (index + 2) / 11)
      const days = j === 0 ? [0, 7, previousMonth][i % 3] : (i + j) % 10 < index + 1 ? 0 : 7
      return { ...a, days: earned ? days : null }
    })
    total += await addScore(db, id, p, { ...g, achievements, award: null })
  }
  // Keep the mock leaderboard totals stable when a player signs in.
  await db.query(`INSERT INTO steam_cache(cache_key,user_id,cache_data,expires_at)
    VALUES ($1,$2,$3,now() + interval '1 day')`, ['score:fill:' + id, id,
    json({ complete: true, running: false, points: total, updatedAt: date(0), platforms: {} })])
}

async function library(db, id) {
  const hidden = steam.find(g => g.appId === 413150)
  await db.query(`INSERT INTO hidden_games(user_id,source,game_id,title,image) VALUES ($1,'steam',$2,$3,$4)`,
    [id, hidden.appId, hidden.title, hidden.cover])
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
      won.Description ?? won.description ?? won.detail, won.badgeUrl ?? won.iconUrl ?? raBadgeUrl(won.BadgeName), date(won.days), position])
  }
  const groups = [
    ['Retro favourites', true, ra.slice(0, 7)],
    ['Next up', false, [...steam, ...psn].filter(g => !g.earned && g.total)],
    ['Weekend picks', true, [ra[0], steam[0], psn[1]]],
    ['Hall of fame', false, [steam[2], psn[0]]],
  ]
  for (const [title, visible, games] of groups) {
    const { rows } = await db.query('INSERT INTO game_groups(user_id,title,is_public) VALUES ($1,$2,$3) RETURNING id', [id, title, visible])
    for (const [i, g] of games.entries()) await db.query(`INSERT INTO game_group_items
      (group_id,game_id,source,title,image_icon,console_name,pct_won,num_awarded,max_possible,position)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [rows[0].id, idOf(g), g.source, g.title, g.raId ? new URL(g.cover).pathname : g.cover, g.console ?? 'Steam', g.earned / g.total, g.earned, g.total, i])
  }
}

export async function seed(db, avatarDir) {
  const ids = {}
  for (const p of personas) {
    const id = await addUser(db, p)
    ids[p.username] = id
    if (p.username === 'ivanxmarine') {
      await snapshot(db, p, psn)
      await activity(db, id, p, [...ra, ...steam, ...psn])
      await library(db, id)
    }
    if (p.username === 'amigo') {
      // A current unlock even on Mondays, without changing the admin's recent feed.
      const [first, ...others] = steam
      const achievements = first.achievements.map((a, i) => i === 0 ? { ...a, days: 0 } : a)
      await activity(db, id, p, [...ra, { ...first, achievements, played: 0 }, ...others])
    }
    if (p.username === 'vacio') await snapshot(db, p, [])
    const rank = rankingNames.indexOf(p.username)
    if (rank >= 0) await leaderboard(db, id, p, rank)
  }
  for (const name of ['amigo', ...rankingNames.slice(0, 5)]) {
    await db.query('INSERT INTO follows(follower_id,followed_id) VALUES ($1,$2)', [ids.ivanxmarine, ids[name]])
  }
  for (const name of ['amigo', rankingNames[0], ...rankingNames.slice(5, 7)]) {
    await db.query('INSERT INTO follows(follower_id,followed_id) VALUES ($1,$2)', [ids[name], ids.ivanxmarine])
  }
  await periods(db)
  await avatars(db, ids, avatarDir)
}
