import Image from 'next/image'
import type { GameSource } from '@/types/game'

/** An achievement's badge (square; RA's are 64 px pixel art, kept sharp). Without a picture, an empty square holds its place. `className` sets the size. */
export default function WrapBadge({ src, source, className = 'size-14' }: { src: string | null; source: GameSource; className?: string }) {
  const box = `shrink-0 rounded-box ring-1 ring-ink/10 ${className}`
  if (!src) return <span aria-hidden="true" className={`block bg-ink/10 ${box}`} />
  return <Image src={src} alt="" width={96} height={96} unoptimized className={`${box} object-cover ${source === 'ra' ? '[image-rendering:pixelated]' : ''}`} />
}
