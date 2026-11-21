'use client'

import { useState } from 'react'
import Image from 'next/image'
import PlatformLogo from '@/components/platform-logo/PlatformLogo'
import { useRaBoxArt } from '@/hooks/useRaBoxArt'
import { steamAssetUrl } from '@/lib/steamAssets'
import { IGDB_COVER, PORTRAIT, raBoxRatio } from '@/utils/coverRatio'
import type { WrapArt } from '@/utils/wrapYear'

type CoverGame = Pick<WrapArt, 'source' | 'id' | 'console' | 'art'>

/** A cover's width over its height: RA's box art by console, Steam's portrait, Sony's and IGDB's 3:4. */
export function coverRatio(game: Pick<CoverGame, 'source' | 'console'>): number {
  return game.source === 'steam' ? PORTRAIT : game.source === 'ra' ? raBoxRatio(game.console) : IGDB_COVER
}

/** Where a cover may come from, best first: RA's box art then its icon, Steam's portrait then its header, the snapshot's own art. */
function sourcesOf(game: CoverGame, boxArt: string | undefined): string[] {
  const list = game.source === 'ra' ? [boxArt, game.art] : game.source === 'steam' ? [steamAssetUrl(game.id, 'cover'), steamAssetUrl(game.id, 'header'), game.art] : [game.art]
  return [...new Set(list.filter((s): s is string => Boolean(s)))]
}

/** The picture, one source after another until one loads. Its box never changes: when none does, a quiet square with the platform's small logo takes its place, at the slot's size. */
function CoverImage({ sources, source }: { sources: string[]; source: CoverGame['source'] }) {
  const [index, setIndex] = useState(0)
  if (index >= sources.length) {
    return (
      <span aria-hidden="true" className="size-full flex items-center justify-center overflow-hidden rounded-box bg-ink/10 ring-1 ring-ink/10">
        <PlatformLogo source={source} size={16} />
      </span>
    )
  }
  return (
    <Image
      // Mounted again on each step, so the browser does not keep the failed request.
      key={sources[index]}
      src={sources[index]}
      alt=""
      width={240}
      height={320}
      unoptimized
      onError={() => setIndex((i) => i + 1)}
      className="size-full object-cover rounded-box ring-1 ring-ink/10 shadow-xl shadow-black/40"
    />
  )
}

/**
 * A game's cover at its natural ratio, in a box that holds its shape while the picture comes, so nothing jumps. `className`
 * sets the height. A picture that fails or is missing is a placeholder inside the same box, never a logo bigger than it.
 */
export default function WrapCover({ game, className = 'h-24' }: { game: CoverGame; className?: string }) {
  const boxArt = useRaBoxArt(game.source === 'ra' ? [game.id] : [])[game.id]
  const sources = sourcesOf(game, boxArt)
  return (
    <span className={`block shrink-0 overflow-hidden rounded-box ${className}`} style={{ aspectRatio: coverRatio(game) }}>
      {/* Keyed by its sources: the box art arriving late starts the chain again from it. */}
      <CoverImage key={sources.join('|')} sources={sources} source={game.source} />
    </span>
  )
}
