'use client'

import { useState } from 'react'
import Image from 'next/image'
import type { GameSource } from '@/types/game'

/**
 * An achievement's badge (square; RA's are 64 px pixel art, kept sharp). Without a picture, or when it fails to load, an empty
 * square holds its place at the same size, never the browser's broken-image icon. `className` sets the size.
 */
export default function WrapBadge({ src, source, className = 'size-14' }: { src: string | null; source: GameSource; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  const box = `shrink-0 rounded-box ring-1 ring-ink/10 ${className}`
  if (!src || failed === src) return <span aria-hidden="true" className={`block bg-ink/10 ${box}`} />
  return <Image src={src} alt="" width={96} height={96} unoptimized onError={() => setFailed(src)} className={`${box} object-cover ${source === 'ra' ? '[image-rendering:pixelated]' : ''}`} />
}
