'use client'

import { useState, type ReactNode } from 'react'
import Button from './Button'
import ChartTip, { ChartHits } from './ChartTip'
import RangeSlider from './RangeSlider'

export type ScatterPoint = {
  key: string
  /** Across: hours, minutes, any amount from 0. */
  x: number
  /** Up: the other amount. */
  y: number
  /** What the point is, in a line, for a screen reader. */
  label: string
  /** The tooltip. */
  tip: ReactNode
  /** The cover drawn as the point, sized by its box. */
  cover: ReactNode
  href?: string
}

/** Room kept to every edge, in px: a point at 0 or at the top is still whole, grown too. */
const PAD = 26

/** How far along an axis a value sits, 0 to 1: a square-root scale, so the small ones do not pile up in the corner. */
export const scatterAt = (value: number, max: number) => (max > 0 ? Math.sqrt(Math.min(Math.max(value, 0), max) / max) : 0)

/** The zoom's track: 0 to 100 along the same square-root scale as the plane, so its thumbs stand under the covers. */
const TRACK = 100

/** That place as CSS, inside the room kept to the edges. */
const place = (share: number) => `calc(${PAD}px + ${share} * (100% - ${2 * PAD}px))`

/**
 * Two amounts against each other, every thing a cover on the plane (a game's achievements against its hours).
 * Square-root scales on both axes, faint midlines, and two corners named (`corners`: top left, bottom right). A
 * point is looked at on hover, focus or tap (`ChartTip`): it grows, rings in the accent, draws its guides to both
 * axes, and the others dim. With `href` a point is a link. A range bar under the plane zooms across: its thumbs pick a
 * stretch of the axis, the plane shows only the points in it, both axes refitted to them (the marks on the bar say where
 * every point sits), and "see all" (`zoom.reset`) goes back.
 */
export default function CoverScatter({
  points,
  label,
  xLabel,
  yLabel,
  xFormat,
  corners,
  zoom,
}: {
  points: ScatterPoint[]
  /** The chart's name, for a screen reader. */
  label: string
  xLabel: string
  yLabel: string
  /** A value across in words, for the axis's ends and the zoom's thumbs. */
  xFormat: (x: number) => string
  corners: { topLeft: [string, string]; bottomRight: [string, string] }
  /** The zoom's words: each thumb's name and the button that shows everything again. */
  zoom: { from: string; to: string; reset: string }
}) {
  const [[from, to], setRange] = useState<[number, number]>([0, TRACK])
  const maxX = Math.max(0, ...points.map((p) => p.x))
  // A thumb's place back to a value: the square-root scale undone.
  const valueAt = (place: number) => maxX * (place / TRACK) ** 2
  const along = (x: number) => scatterAt(x, maxX) * TRACK
  const zoomed = from > 0 || to < TRACK
  const shown = points.filter((p) => along(p.x) >= from && along(p.x) <= to)
  const maxY = Math.max(0, ...shown.map((p) => p.y))

  return (
    <div className="grid grid-cols-[1rem_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-1.5 flex-1">
      <span aria-hidden="true" className="[writing-mode:vertical-rl] rotate-180 text-center text-[10px] text-text-secondary">
        {yLabel}
      </span>
      <ChartHits label={label} className="relative min-h-56 overflow-hidden">
        <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-ink/5" />
        <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-ink/5" />
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-px bg-hairline" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-hairline" />
        <span aria-hidden="true" className="absolute left-2.5 top-2 flex flex-col text-[11px] pointer-events-none">
          <span className="font-bold text-text-main">{corners.topLeft[0]}</span>
          <span className="text-text-secondary">{corners.topLeft[1]}</span>
        </span>
        <span aria-hidden="true" className="absolute right-2.5 bottom-2 flex flex-col items-end text-right text-[11px] pointer-events-none">
          <span className="font-bold text-text-main">{corners.bottomRight[0]}</span>
          <span className="text-text-secondary">{corners.bottomRight[1]}</span>
        </span>
        {shown.map((p, i) => (
          <ChartTip
            key={p.key}
            label={p.label}
            tip={p.tip}
            href={p.href}
            index={i}
            className="group absolute size-9 -ml-4.5 -mb-4.5 rounded-icon enter-card data-active:z-10"
            style={{ left: place((along(p.x) - from) / (to - from)), bottom: place(scatterAt(p.y, maxY)) }}
          >
            {/* The guides: from the point to both axes, cut by the plane's edge. */}
            <span aria-hidden="true" className="absolute right-1/2 top-1/2 w-[200vw] border-t border-dashed border-accent/50 opacity-0 group-data-active:opacity-100 transition-opacity" />
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-[200vh] border-l border-dashed border-accent/50 opacity-0 group-data-active:opacity-100 transition-opacity" />
            <span className="relative block size-full overflow-hidden rounded-icon bg-bg-tertiary shadow-[0_0_0_2px_rgb(var(--ink)/0.15)] transition-[transform,box-shadow] duration-(--motion-hover) ease-out group-data-active:scale-125 group-data-active:shadow-[0_0_0_2px_rgb(var(--accent)),0_8px_20px_-6px_rgb(0_0_0/0.6)] [&>*]:size-full">
              {p.cover}
            </span>
          </ChartTip>
        ))}
      </ChartHits>
      <span />
      <div className="flex items-center justify-between text-[10px] text-text-secondary">
        <span aria-hidden="true">{from > 0 ? xFormat(valueAt(from)) : 0}</span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true">{xLabel}</span>
          {/* Taller than the row: the margins keep the row's height, so nothing moves under a thumb being dragged. */}
          {zoomed && (
            <Button variant="quiet" size="sm" className="-my-2.5 text-xs" onClick={() => setRange([0, TRACK])}>
              {zoom.reset}
            </Button>
          )}
        </span>
        <span aria-hidden="true">{xFormat(valueAt(to))}</span>
      </div>
      <span />
      <RangeSlider
        value={[from, to]}
        onChange={setRange}
        max={TRACK}
        labels={[zoom.from, zoom.to]}
        valueText={(place) => xFormat(valueAt(place))}
        marks={points.map((p) => along(p.x) / TRACK)}
        className="mx-[19px]"
      />
    </div>
  )
}
