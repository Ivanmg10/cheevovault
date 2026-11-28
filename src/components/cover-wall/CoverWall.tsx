import CoverTile from '@/components/cover-tile/CoverTile'
import { WALL_TILTS } from '@/utils/artWall'

/** Tiles in the wall: more than any banner shows (four rows at 2560 px), so it is never short. */
const TILES = 96

/** `arts` dealt into `count` tiles, in turn, again when there are fewer. Empty when there are none. */
export function wallTiles(arts: string[], count = TILES): string[] {
  return arts.length === 0 ? [] : Array.from({ length: count }, (_, i) => arts[i % arts.length])
}

/**
 * A card's background made of covers (the owner's pick for the collection banner, 2026-11-28, from the wrap banner's first
 * version): a wall of tilted tiles behind the whole card, as the landing's title screen draws its art wall (`CoverTile`),
 * the accent over it (`mix-blend-color`), the scan lines and a shade that keeps the text readable (dark on the text's side,
 * from the left on a desktop and from the top on a phone). Decoration: hidden from assistive tech, nothing when there is no art.
 */
export default function CoverWall({ arts }: { arts: string[] }) {
  const tiles = wallTiles(arts)
  if (tiles.length === 0) return null
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 pointer-events-none select-none">
      <div className="absolute -inset-x-6 -inset-y-10 flex flex-wrap content-center gap-3 sm:gap-3.5 -rotate-[4deg] opacity-60">
        {tiles.map((src, i) => (
          <CoverTile key={i} src={src} size="size-16 sm:size-20" style={{ transform: `rotate(${(i % 2 ? 1 : -1) * (WALL_TILTS[i % WALL_TILTS.length] / 3)}deg)` }} />
        ))}
      </div>
      <div className="absolute inset-0 bg-accent mix-blend-color opacity-35" />
      <div className="scanlines absolute inset-0" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--bg-card)/0.92)_0%,rgb(var(--bg-card)/0.84)_55%,rgb(var(--bg-card)/0.45)_82%,rgb(var(--bg-card)/0.3))] lg:bg-[linear-gradient(90deg,rgb(var(--bg-card)/0.94)_0%,rgb(var(--bg-card)/0.82)_38%,rgb(var(--bg-card)/0.3)_72%,rgb(var(--bg-card)/0.12))]" />
    </div>
  )
}
