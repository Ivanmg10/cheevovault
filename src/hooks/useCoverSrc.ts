'use client'

import { steamAssetUrl } from '@/lib/steamAssets'
import type { GameSource } from '@/types/game'
import { useRaBoxArt } from './useRaBoxArt'

/**
 * The picture a game's cover is (null without a game): the one `GameCover` shows, for a place that needs its address
 * (a blurred backdrop): RA's box art (its icon until it comes), Steam's portrait, PSN's and Xbox's own art.
 */
export function useCoverSrc(game: { source: GameSource; id: number; iconUrl?: string } | undefined): string | null {
  const boxArt = useRaBoxArt(game?.source === 'ra' ? [game.id] : [])
  if (!game) return null
  if (game.source === 'ra') return boxArt[game.id] ?? game.iconUrl ?? null
  if (game.source === 'steam') return steamAssetUrl(game.id, 'cover')
  return game.iconUrl ?? null
}
