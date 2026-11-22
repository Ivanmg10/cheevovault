import Image from 'next/image'
import { FadeImage } from '@/components/ui/FadeImage'

/** `alt` names the picture for a screen reader; `caption` is shown under it, only when it says more than a number. */
export type GameHeroShot = { src: string; alt: string; caption?: string; full?: string }

/** The pictures' grid: from lg it takes the column's room left under the tiles. `GameInfoSkeleton` draws the same. */
export const MEDIA_GRID = 'grid grid-cols-2 gap-2 lg:flex-1 lg:min-h-0'

/** Its row from lg: one row that takes the room left under the tiles, 8.75rem at least, so it never folds to nothing. */
export const MEDIA_ROWS = 'lg:grid-rows-[minmax(8.75rem,1fr)]'

/** A picture's box: 320:224 on a phone; from lg, one that grows fills its row across the column. */
export const MEDIA_BOX = 'aspect-[320/224] lg:aspect-auto lg:h-full'

/**
 * The pictures under a game's figures (RA's title screen and in-game shot, with
 * their captions; a store's screenshots, with none); a picture with a larger
 * version opens it.
 *
 * Two at most, side by side, half the column each, on every screen (the owner,
 * 2026-11-22: the stacked layout of #192, and a third picture under the first,
 * are gone). From lg they grow to the height left in the column; a picture that
 * grows is shown whole over a blurred copy of itself, never cropped, as the cover
 * is. A single picture takes the whole row.
 */
export default function GameHeroMedia({ shots }: { shots: (GameHeroShot | null)[] }) {
  const shown = shots.filter((s): s is GameHeroShot => s !== null).slice(0, 2)
  if (shown.length === 0) return null

  return (
    <div className={`${MEDIA_GRID} ${MEDIA_ROWS}`}>
      {shown.map((s) => {
        const img = (
          <span
            className={`relative block w-full rounded-tile overflow-hidden ring-1 ring-inset ring-ink/10 ${MEDIA_BOX}`}
          >
            <Image src={s.src} alt="" aria-hidden="true" fill sizes="420px" unoptimized className="max-lg:hidden object-cover scale-125 blur-xl brightness-[0.45]" />
            <FadeImage
              src={s.src}
              alt={s.alt}
              fill
              sizes="(min-width: 1024px) 220px, 50vw"
              unoptimized
              className="absolute! inset-0"
              imgClassName="w-full h-full object-cover lg:object-contain"
            />
          </span>
        )
        return (
          <figure
            key={s.src}
            className={`flex flex-col gap-1.5 m-0 min-w-0 lg:min-h-0 ${shown.length === 1 ? 'col-span-2' : ''}`}
          >
            {s.full ? (
              <a href={s.full} target="_blank" rel="noopener noreferrer" className="block flex-1 min-h-0 rounded-tile hover:ring-2 hover:ring-accent/60 focus-ring transition-shadow">
                {img}
              </a>
            ) : (
              <div className="flex-1 min-h-0">{img}</div>
            )}
            {s.caption && <figcaption className="text-[0.8125rem] text-text-secondary truncate">{s.caption}</figcaption>}
          </figure>
        )
      })}
    </div>
  )
}
