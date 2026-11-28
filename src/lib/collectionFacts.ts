import { queryRows } from '@/lib/queryRows'
import { notHidden } from '@/lib/gameVisibility'
import { gameKey } from '@/utils/gameRef'
import type { GameSource } from '@/types/game'
import type { HardFacts, ReleaseYears } from '@/utils/collectionCharts'

/** What the collection page's charts need that the libraries do not carry, by game key. */
export type CollectionFacts = { hardest: HardFacts; years: ReleaseYears }

/**
 * Two things the app keeps, answered from the database only (never a platform).
 * - How hard the hardest achievement of each finished game is: `score_games.hardness`, the Vault Points' own
 *   relative rarity of the rarest earned achievement, so platforms compare (migrations/054; null or -1 is unknown,
 *   and a game without it is not ranked). Next to it, the share of players to read: a PlayStation game keeps its
 *   platinum's rarity when it has one earned (`psn_trophies.rarity`, migrations/048), which reads better ("has the
 *   platinum"); every other game, and a PlayStation one with no platinum, takes `score_games.rarest`, the lowest rarity
 *   among the achievements the player earned (migrations/053).
 * - The release year of each game: `game_release` first (one row per game, filled by the platforms' reads), then
 *   the years the player's groups looked up for their decade filter (`game_group_items.release_year`, migrations/023).
 * The player's own rows only; a hidden game is left out.
 */
export async function loadCollectionFacts(userId: number, psnAccountId?: string | null): Promise<CollectionFacts> {
  const [trophies, scored, kept, grouped] = await Promise.all([
    psnAccountId
      ? queryRows<{ game_id: number; platinum: number | null; rarest: number | null }>(
          `SELECT (pg.game->>'id')::int AS game_id,
                  min(t.rarity) FILTER (WHERE t.type = 'platinum') AS platinum,
                  min(t.rarity) AS rarest
             FROM psn_player_trophies e
             JOIN psn_player_games pg ON pg.account_id = e.account_id AND pg.title_id = e.title_id
             JOIN psn_trophies t ON t.title_id = e.title_id AND t.trophy_id = e.trophy_id
            WHERE e.account_id = $1 AND t.rarity IS NOT NULL
            GROUP BY (pg.game->>'id')::int`,
          [psnAccountId],
        )
      : Promise.resolve([]),
    queryRows<{ source: GameSource; game_id: string; rarest: number; hardness: number }>(
      `SELECT g.source, g.game_id, g.rarest, g.hardness FROM score_games g
        WHERE g.user_id = $1 AND g.rarest > 0 AND g.hardness > 0 AND g.total > 0 AND g.earned >= g.total AND ${notHidden('g')}`,
      [userId],
    ),
    queryRows<{ source: GameSource; game_id: string; year: number }>(
      `SELECT r.source, r.game_id, r.year FROM game_release r
         JOIN score_games g ON g.source = r.source AND g.game_id = r.game_id
        WHERE g.user_id = $1 AND r.year > 0 AND ${notHidden('g')}`,
      [userId],
    ),
    queryRows<{ source: GameSource; game_id: number; year: number }>(
      `SELECT i.source, i.game_id, max(i.release_year) AS year
         FROM game_group_items i JOIN game_groups g ON g.id = i.group_id
        WHERE g.user_id = $1 AND i.release_year > 0
        GROUP BY i.source, i.game_id`,
      [userId],
    ),
  ])

  const hardest: HardFacts = {}
  for (const r of scored) hardest[gameKey(r.source, Number(r.game_id))] = { rarity: r.rarest, platinum: false, hardness: r.hardness }
  // A PlayStation game's share of players is its platinum's (else its rarest trophy's); the order stays the hardness's.
  for (const r of trophies) {
    const key = gameKey('psn', r.game_id)
    const rarity = r.platinum ?? r.rarest
    if (hardest[key] && rarity !== null) hardest[key] = { ...hardest[key], rarity, platinum: r.platinum !== null }
  }
  const years: ReleaseYears = {}
  for (const r of grouped) years[gameKey(r.source, r.game_id)] = r.year
  for (const r of kept) years[gameKey(r.source, Number(r.game_id))] = r.year
  return { hardest, years }
}
