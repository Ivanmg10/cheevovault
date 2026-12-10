'use client'

/** The thumb's width in px: the track is inset by half of it, so a value's place is the same as on a chart padded alike. */
const THUMB = 14

// Two native ranges laid on one track: the inputs let the pointer through, their thumbs take it. Both engines' thumbs,
// written out (Tailwind reads class names as written). Upright, as every small control.
const INPUT =
  'pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent outline-none ' +
  '[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-bg-main [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:transition-shadow ' +
  '[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-bg-main [&::-moz-range-thumb]:bg-accent [&::-moz-range-thumb]:transition-shadow ' +
  'focus-visible:[&::-webkit-slider-thumb]:shadow-[0_0_0_3px_rgb(var(--accent)/0.5)] focus-visible:[&::-moz-range-thumb]:shadow-[0_0_0_3px_rgb(var(--accent)/0.5)] ' +
  'active:[&::-webkit-slider-thumb]:cursor-grabbing active:[&::-moz-range-thumb]:cursor-grabbing'

/** A share of the track (0 to 1) as CSS, inside the half thumb kept at each end. */
const at = (share: number) => `calc(${THUMB / 2}px + ${share} * (100% - ${THUMB}px))`

/**
 * A range picked on one track with two thumbs (from, to), on a scale from 0 to `max`: by pointer, touch or the arrow
 * keys, each thumb a native slider named by `labels` and read out by `valueText`. The thumbs keep `gap` apart. `marks`
 * (shares, 0 to 1) are faint ticks on the track: where the things it ranges over sit. `className` is for layout only.
 */
export default function RangeSlider({
  value: [from, to],
  onChange,
  labels,
  valueText,
  max = 100,
  gap = 5,
  marks = [],
  className = '',
}: {
  value: [number, number]
  onChange: (value: [number, number]) => void
  /** What each thumb sets, for a screen reader. */
  labels: [string, string]
  /** A value in words (a thumb at 40 reads "3 h"). */
  valueText: (value: number) => string
  max?: number
  gap?: number
  marks?: number[]
  className?: string
}) {
  return (
    <div className={`relative h-6 ${className}`}>
      <span aria-hidden="true" className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink/10" style={{ left: at(0), right: `${THUMB / 2}px` }} />
      <span aria-hidden="true" className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent/50" style={{ left: at(from / max), width: `calc(${(to - from) / max} * (100% - ${THUMB}px))` }} />
      {marks.map((share, i) => (
        <span key={i} aria-hidden="true" className="absolute top-0.5 h-1.5 w-px bg-ink/30" style={{ left: at(share) }} />
      ))}
      <input
        type="range"
        aria-label={labels[0]}
        aria-valuetext={valueText(from)}
        min={0}
        max={max}
        value={from}
        onChange={(e) => onChange([Math.min(Number(e.target.value), to - gap), to])}
        className={INPUT}
      />
      <input
        type="range"
        aria-label={labels[1]}
        aria-valuetext={valueText(to)}
        min={0}
        max={max}
        value={to}
        onChange={(e) => onChange([from, Math.max(Number(e.target.value), from + gap)])}
        className={INPUT}
      />
    </div>
  )
}
