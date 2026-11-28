'use client'

import { steamAssetUrl } from '@/lib/steamAssets'
import type { GameSource } from '@/types/game'
import { useRaBoxArt } from './useRaBoxArt'
import { useImageTint } from './useImageTint'

/**
 * The colour of a game's cover ("r g b", null while it is read), from the same picture `GameCover` shows:
 * RA's box art (its icon until it comes), Steam's portrait, PSN's and Xbox's own art.
 */
export function useCoverTint(game: { source: GameSource; id: number; iconUrl?: string } | undefined): string | null {
  const boxArt = useRaBoxArt(game?.source === 'ra' ? [game.id] : [])
  const src = !game
    ? null
    : game.source === 'ra' ? boxArt[game.id] ?? game.iconUrl
    : game.source === 'steam' ? steamAssetUrl(game.id, 'cover')
    : game.iconUrl
  return useImageTint(src)
}
