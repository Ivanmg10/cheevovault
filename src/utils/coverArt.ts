import { steamAssetUrl } from '@/lib/steamAssets'
import type { GameSource } from '@/types/game'

/**
 * The picture of a game for a place that only needs one address, never the box art an RA page looks up: Steam's
 * portrait, else the platform's own icon (RA's, PSN's, Xbox's). Null when it has none.
 */
export function wallArt(game: { source: GameSource; id: number; imageUrl?: string }): string | null {
  return game.source === 'steam' ? steamAssetUrl(game.id, 'cover') : game.imageUrl ?? null
}
