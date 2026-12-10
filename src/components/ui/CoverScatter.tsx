'use client'

import type { ReactNode } from 'react'
import ChartTip, { ChartHits } from './ChartTip'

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

/** That place as CSS, inside the room kept to the edges. */
const place = (share: number) => `calc(${PAD}px + ${share} * (100% - ${2 * PAD}px))`

/**
 * Two amounts against each other, every thing a cover on the plane (a game's achievements against its hours).
 * Square-root scales on both axes, faint midlines, and two corners named (`corners`: top left, bottom right). A
 * point is looked at on hover, focus or tap (`ChartTip`): it grows, rings in the accent, draws its guides to both
 * axes, and the others dim. With `href` a point is a link.
 */
export default function CoverScatter({
  points,
  label,
  xLabel,
  yLabel,
  xMax,
  corners,
}: {
  points: ScatterPoint[]
  /** The chart's name, for a screen reader. */
  label: string
  xLabel: string
  yLabel: string
  /** The largest value across, written at the end of the axis. */
  xMax: string
  corners: { topLeft: [string, string]; bottomRight: [string, string] }
}) {
  const maxX = Math.max(0, ...points.map((p) => p.x))
  const maxY = Math.max(0, ...points.map((p) => p.y))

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
        {points.map((p, i) => (
          <ChartTip
            key={p.key}
            label={p.label}
            tip={p.tip}
            href={p.href}
            index={i}
            className="group absolute size-9 -ml-4.5 -mb-4.5 rounded-icon enter-card data-active:z-10"
            style={{ left: place(scatterAt(p.x, maxX)), bottom: place(scatterAt(p.y, maxY)) }}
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
      <div aria-hidden="true" className="flex justify-between text-[10px] text-text-secondary">
        <span>0</span>
        <span>{xLabel}</span>
        <span>{xMax}</span>
      </div>
    </div>
  )
}
