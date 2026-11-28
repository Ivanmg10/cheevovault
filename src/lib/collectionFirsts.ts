import { queryRows } from '@/lib/queryRows'
import { notHidden } from '@/lib/gameVisibility'
import { gameKey } from '@/utils/gameRef'
import { utcDay } from '@/utils/dates'
import type { GameSource } from '@/types/game'

type Row = { source: GameSource; game_id: number; unlocks: [number, number][] | null }

/**
 * The first day each of a player's games was played, by game key ("steam:620": "2024-05-02"), from the
 * `[unix day, points]` pairs the score keeps (`score_games.unlocks`, migrations/040): the smallest day that is
 * known, since 0 means the platform gave no date. Only the games with every achievement (what the collection can ask
 * about), hidden games left out, and Xbox only when the player may use it. Database only, never a platform.
 */
export async function loadFirsts(userId: number, withXbox: boolean): Promise<Record<string, string>> {
  const rows = await queryRows<Row>(
    `SELECT g.source, g.game_id::float8 AS game_id, g.unlocks FROM score_games g
      WHERE g.user_id = $1 AND g.total > 0 AND g.earned >= g.total AND ${notHidden('g')}
        ${withXbox ? '' : "AND g.source <> 'xbox'"}`,
    [userId],
  )
  const firsts: Record<string, string> = {}
  for (const r of rows) {
    const days = (r.unlocks ?? []).map(([t]) => t).filter((t) => t > 0)
    if (days.length) firsts[gameKey(r.source, r.game_id)] = utcDay(Math.min(...days) * 1000)
  }
  return firsts
}
