'use client'

import { useCallback, useState } from 'react'
import Image from 'next/image'
import PlatformLogo from '@/components/platform-logo/PlatformLogo'
import { useRaBoxArt } from '@/hooks/useRaBoxArt'
import { steamAssetUrl } from '@/lib/steamAssets'
import { IGDB_COVER, PORTRAIT, raBoxRatio } from '@/utils/coverRatio'
import type { WrapArt } from '@/utils/wrapYear'

type CoverGame = Pick<WrapArt, 'source' | 'id' | 'console' | 'art'>

/** The shape a cover holds until its picture's size is known, width over height: RA's box art by console, Steam's portrait, Sony's and IGDB's 3:4. */
export function coverRatio(game: Pick<CoverGame, 'source' | 'console'>): number {
  return game.source === 'steam' ? PORTRAIT : game.source === 'ra' ? raBoxRatio(game.console) : IGDB_COVER
}

/** Where a cover may come from, best first: RA's box art then its icon, Steam's portrait then its header, the snapshot's own art. */
function sourcesOf(game: CoverGame, boxArt: string | undefined): string[] {
  const list = game.source === 'ra' ? [boxArt, game.art] : game.source === 'steam' ? [steamAssetUrl(game.id, 'cover'), steamAssetUrl(game.id, 'header'), game.art] : [game.art]
  return [...new Set(list.filter((s): s is string => Boolean(s)))]
}

/** The picture, one source after another until one loads, reporting its own ratio. When none does, a quiet square with the platform's small logo takes its place, at the slot's size. */
function CoverImage({ sources, source, onRatio }: { sources: string[]; source: CoverGame['source']; onRatio: (ratio: number | null) => void }) {
  const [index, setIndex] = useState(0)
  const read = (img: HTMLImageElement) => img.naturalWidth > 0 && onRatio(img.naturalWidth / img.naturalHeight)
  // A cached picture can finish before React attaches onLoad: read it on mount.
  const seen = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) onRatio(img.naturalWidth / img.naturalHeight)
  }, [onRatio])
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
      ref={seen}
      src={sources[index]}
      alt=""
      width={240}
      height={320}
      unoptimized
      onLoad={(e) => read(e.currentTarget)}
      onError={() => {
        onRatio(null)
        setIndex((i) => i + 1)
      }}
      // The box is the picture's own shape once it is loaded, so nothing is cropped and nothing letterboxed.
      className="size-full object-contain rounded-box ring-1 ring-ink/10 shadow-xl shadow-black/40"
    />
  )
}

/**
 * A game's cover shown whole at its own ratio (#203: never cropped, never letterboxed). The box holds the expected shape
 * (`coverRatio`) until the picture's real size is known, then takes it, so nothing jumps by more than the difference.
 * `className` sets the height and the width follows; `onRatio` tells a row the real ratio so it can fit what it shows. A picture
 * that fails or is missing is a placeholder inside the same box, never a logo bigger than it.
 */
export default function WrapCover({ game, className = 'h-24', onRatio }: { game: CoverGame; className?: string; onRatio?: (ratio: number) => void }) {
  const boxArt = useRaBoxArt(game.source === 'ra' ? [game.id] : [])[game.id]
  const sources = sourcesOf(game, boxArt)
  const [natural, setNatural] = useState<number | null>(null)
  const report = useCallback(
    (ratio: number | null) => {
      setNatural(ratio)
      if (ratio) onRatio?.(ratio)
    },
    [onRatio],
  )
  return (
    <span className={`block shrink-0 overflow-hidden rounded-box ${className}`} style={{ aspectRatio: natural ?? coverRatio(game) }}>
      {/* Keyed by its sources: the box art arriving late starts the chain again from it. */}
      <CoverImage key={sources.join('|')} sources={sources} source={game.source} onRatio={report} />
    </span>
  )
}
