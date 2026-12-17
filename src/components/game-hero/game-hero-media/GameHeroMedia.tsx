import Image from 'next/image'

/** `alt` names the picture for a screen reader; `caption` is shown under it, only when it says more than a number. */
export type GameHeroShot = { src: string; alt: string; caption?: string; full?: string }

export const MEDIA_GRID = 'grid grid-cols-2 gap-2 items-start'
const FRAME = 'inline-block max-w-full rounded-tile overflow-hidden ring-1 ring-ink/10'

/** Up to two screenshots at natural size, shrinking to fit their columns. A lone shot gets the whole row. */
export default function GameHeroMedia({ shots }: { shots: (GameHeroShot | null)[] }) {
  const shown = shots.filter((s): s is GameHeroShot => s !== null).slice(0, 2)
  if (shown.length === 0) return null

  return (
    <div className={MEDIA_GRID}>
      {shown.map((s) => {
        const img = (
          <Image src={s.src} alt={s.alt} width={0} height={0} unoptimized className="block w-auto h-auto max-w-full" />
        )
        return (
          <figure
            key={s.src}
            className={`flex flex-col items-center gap-1.5 m-0 min-w-0 text-center ${shown.length === 1 ? 'col-span-2' : ''}`}
          >
            {s.full ? (
              <a
                href={s.full}
                target="_blank"
                rel="noopener noreferrer"
                className={`${FRAME} hover:ring-2 hover:ring-accent/60 focus-ring transition-shadow`}
              >
                {img}
              </a>
            ) : (
              <div className={FRAME}>{img}</div>
            )}
            {s.caption && <figcaption className="text-[0.8125rem] text-text-secondary truncate max-w-full">{s.caption}</figcaption>}
          </figure>
        )
      })}
    </div>
  )
}
