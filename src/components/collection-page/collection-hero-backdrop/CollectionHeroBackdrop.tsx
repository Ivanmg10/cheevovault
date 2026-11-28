'use client'

import { useState } from 'react'
import Image from 'next/image'

/**
 * The collection hero's ground: the latest game's cover, blurred, under a veil of the card's own colour so the
 * text and the figures keep their contrast in every theme. It fades in when the picture is in; until then, and
 * if it never comes, the card keeps its accent wash.
 */
export default function CollectionHeroBackdrop({ src }: { src: string | null }) {
  const [loaded, setLoaded] = useState<string | null>(null)
  return (
    <div aria-hidden="true" data-testid="hero-backdrop" className="absolute inset-0 pointer-events-none">
      {src && (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          unoptimized
          sizes="100vw"
          onLoad={() => setLoaded(src)}
          className={`object-cover object-[50%_30%] scale-110 blur-xl transition-opacity duration-(--motion-open) ${loaded === src ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      <div className="absolute inset-0 bg-linear-to-r from-bg-card/85 via-bg-card/50 to-bg-card/15" />
    </div>
  )
}
