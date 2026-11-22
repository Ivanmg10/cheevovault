import { queryRows } from '@/lib/queryRows'
import { gameKey } from '@/utils/gameRef'
import type { GameSource } from '@/types/game'
import type { HardFacts, ReleaseYears } from '@/utils/collectionCharts'

/** What the collection page's charts need that the libraries do not carry, by game key. */
export type CollectionFacts = { hardest: HardFacts; years: ReleaseYears }

/**
 * Two things the app already keeps, answered from the database only (never a platform): how rare the hardest trophy
 * of each PlayStation game is, from the stored trophy lists (`psn_trophies.rarity`, the platinum's when the game has
 * one earned, else the rarest earned: migrations/048), and the release year of the games in the player's groups
 * (`game_group_items.release_year`, looked up once and kept when a group's decade filter is used: migrations/023).
 * Steam and RetroAchievements keep neither per game, so they are not here.
 */
export async function loadCollectionFacts(userId: number, psnAccountId?: string | null): Promise<CollectionFacts> {
  const [trophies, released] = await Promise.all([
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
    queryRows<{ source: GameSource; game_id: number; year: number }>(
      `SELECT i.source, i.game_id, max(i.release_year) AS year
         FROM game_group_items i JOIN game_groups g ON g.id = i.group_id
        WHERE g.user_id = $1 AND i.release_year > 0
        GROUP BY i.source, i.game_id`,
      [userId],
    ),
  ])

  const hardest: HardFacts = {}
  for (const r of trophies) {
    const rarity = r.platinum ?? r.rarest
    if (rarity !== null) hardest[gameKey('psn', r.game_id)] = { rarity, platinum: r.platinum !== null }
  }
  const years: ReleaseYears = {}
  for (const r of released) years[gameKey(r.source, r.game_id)] = r.year
  return { hardest, years }
}
