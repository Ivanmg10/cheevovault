import GameCover from '@/components/game-cover/GameCover'
import { IGDB_COVER, PORTRAIT, raBoxRatio } from '@/utils/coverRatio'
import type { WrapArt } from '@/utils/wrapYear'

/**
 * A game's cover at its natural ratio (the game page's rules: RA's box art by console, Steam's portrait, Sony's and
 * IGDB's 3:4), in a box that holds its shape while the picture comes, so nothing jumps. `className` sets the height.
 */
export default function WrapCover({ game, className = 'h-24' }: { game: Pick<WrapArt, 'source' | 'id' | 'console' | 'art'>; className?: string }) {
  const ratio = game.source === 'steam' ? PORTRAIT : game.source === 'ra' ? raBoxRatio(game.console) : IGDB_COVER
  return (
    <span className={`block shrink-0 ${className}`} style={{ aspectRatio: ratio }}>
      <GameCover source={game.source} id={game.id} iconUrl={game.art ?? undefined} className="h-full" />
    </span>
  )
}
