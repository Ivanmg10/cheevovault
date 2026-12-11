import { useId } from 'react'

const COLS = 8
const ROWS = 4
const TILE = 82

/** `arts` dealt into the digits' grid, row by row, each row shifted so the same cover is never under another. */
export function yearTiles(arts: string[]): { src: string; x: number; y: number }[] {
  if (arts.length === 0) return []
  return Array.from({ length: COLS * ROWS }, (_, i) => {
    const row = Math.floor(i / COLS)
    return { src: arts[(i + row * 3) % arts.length], x: (i % COLS) * 80, y: row * TILE }
  })
}

/**
 * The wrap banner's picture (the owner's pick of 2026-11-28, "El año gigante"): the year in the display italic, huge, its
 * digits filled with the year's covers (with a margin all round: the italic's overhang and the outline must not be cut) and tinted with its pair, an outline in the pair around them. Without art the digits
 * are the pair alone. Decoration (the year is said in the title): hidden from assistive tech.
 */
export default function WrapBannerYear({ year, arts, className = '' }: { year: number; arts: string[]; className?: string }) {
  const id = useId().replace(/:/g, '')
  const tiles = yearTiles(arts)
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 40 640 270" className={className}>
      <defs>
        <text id={`${id}-t`} x="620" y="290" textAnchor="end" fontSize="330" textLength="600" lengthAdjust="spacingAndGlyphs" className="font-display italic font-extrabold">{year}</text>
        <clipPath id={`${id}-c`}><use href={`#${id}-t`} /></clipPath>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--wrap-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--wrap-b)' }} />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}-c)`}>
        {tiles.map((t, i) => (
          <image key={i} href={t.src} x={t.x} y={t.y} width={TILE} height={TILE} preserveAspectRatio="xMidYMid slice" />
        ))}
        <rect y="40" width="640" height="270" fill={`url(#${id}-g)`} opacity={tiles.length ? 0.5 : 1} style={tiles.length ? { mixBlendMode: 'color' } : undefined} />
      </g>
      <use href={`#${id}-t`} fill="none" stroke={`url(#${id}-g)`} strokeWidth="3" />
    </svg>
  )
}
