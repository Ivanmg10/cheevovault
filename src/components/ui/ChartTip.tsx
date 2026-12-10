'use client'

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useEnterOnView } from '@/hooks/useEnterOnView'
import { TOOLTIP_SURFACE } from './tooltip'

/** The widest a chart tooltip gets (16.25rem), the room kept to the edges of its bounds, and its gap to what it points at. */
const MAX_WIDTH = 260
const MIN_WIDTH = 120
const EDGE = 4
const GAP = 8
/** Beside a hit the pointer sits on, a wider gap: the cursor's arrow reaches down and right of where it points. */
const SIDE_GAP = 16
/** The entrance order stops here: a long row of bars still lands within about half a second. */
const STAGGER_CAP = 12

/**
 * The row of hits of one chart (its bars, its rows): one group for a screen reader, with the chart's name, and the bars
 * grow in only once it is scrolled to (`useEnterOnView`, the bars' own `.enter-grow-*` wait out of sight). The hits must
 * be its direct children: that is what lets the others dim while one is looked at. `className` is for layout only.
 */
export function ChartHits({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  const { ref, className: stage } = useEnterOnView('')
  return (
    <div ref={ref} role="group" aria-label={label} className={`${stage} ${className}`}>
      {children}
    </div>
  )
}

/**
 * Where a tooltip goes: centred above what it points at, below when there is no room (`side`: beside it, right or else
 * left, centred on its height), and always inside `bounds` (a card) and the screen.
 */
function place(anchor: DOMRect, bounds: DOMRect | undefined, tip: HTMLElement, side: boolean) {
  const top = Math.max(bounds?.top ?? 0, EDGE)
  const bottom = Math.min(bounds?.bottom ?? window.innerHeight, window.innerHeight - EDGE)
  const left = Math.max(bounds?.left ?? 0, EDGE)
  const right = Math.min(bounds?.right ?? window.innerWidth, window.innerWidth - EDGE)
  tip.style.maxWidth = `${Math.min(MAX_WIDTH, Math.max(right - left, MIN_WIDTH))}px`
  const { offsetWidth: w, offsetHeight: h } = tip
  const clampY = (y: number) => Math.min(Math.max(y, top), Math.max(top, bottom - h))
  if (side) {
    const after = anchor.right + SIDE_GAP
    tip.style.left = `${after + w <= right ? after : Math.max(left, anchor.left - SIDE_GAP - w)}px`
    tip.style.top = `${clampY(anchor.top + anchor.height / 2 - h / 2)}px`
    tip.style.visibility = 'visible'
    return
  }
  const above = anchor.top - GAP - h
  const below = anchor.bottom + GAP
  const y = above >= top ? above : below + h <= bottom ? below : clampY(above)
  tip.style.left = `${Math.min(Math.max(anchor.left + anchor.width / 2 - w / 2, left), Math.max(left, right - w))}px`
  tip.style.top = `${y}px`
  tip.style.visibility = 'visible'
}

/**
 * What a bar, a row or a cell of a chart says when it is looked at: a tooltip over it on hover, on keyboard focus and on
 * a tap (on a phone a tap focuses it; a tap elsewhere closes it). It sits on `<body>`, so no card clips it, and is kept
 * inside the nearest `[data-tip-bounds]` (the chart's card) and the screen. The hit is focusable and named by `label`
 * (a picture, as a bar is one); the tooltip is its description (`aria-describedby`) while open. While one hit of a row
 * is open the others dim a little (`globals.css` → `[data-chart-hit]`), the open one brightens: no layout change.
 * `as="button"` makes the hit a real button (a calendar cell that already does something: its `onClick` runs too);
 * `href` makes it a link (a game on a chart, which opens its page).
 * `side` puts the tooltip beside the hit rather than above it: for tall hits (a bar's whole column), where above would
 * sit far from the bar or under the pointer.
 * `index` is the hit's place in its row, for the bars' entrance order (`--i`); `className` is for layout.
 */
export default function ChartTip({
  label,
  tip,
  as = 'div',
  href,
  onClick,
  side = false,
  index = 0,
  className = '',
  style,
  children,
}: {
  /** What the hit is, in a line: read when it is focused. */
  label: string
  /** What the tooltip shows. */
  tip: ReactNode
  as?: 'div' | 'button'
  /** Where the hit leads: it is a link, whatever `as` says. */
  href?: string
  onClick?: () => void
  /** Beside the hit, not above it. */
  side?: boolean
  index?: number
  className?: string
  /** Its place, when the chart sets it (a point on a plane). */
  style?: CSSProperties
  children: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLDivElement & HTMLButtonElement & HTMLAnchorElement>(null)
  const box = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (open && anchor.current && box.current) place(anchor.current.getBoundingClientRect(), anchor.current.closest('[data-tip-bounds]')?.getBoundingClientRect(), box.current, side)
  }, [open, side])

  useLayoutEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const Hit = href ? Link : as
  return (
    <>
      <Hit
        ref={anchor}
        href={href as string}
        {...(href ? {} : as === 'div' ? { role: 'img', tabIndex: 0 } : { type: 'button' as const })}
        aria-label={label}
        aria-describedby={open ? id : undefined}
        data-chart-hit=""
        data-active={open ? '' : undefined}
        className={`focus-ring ${className}`}
        style={{ ...style, '--i': Math.min(index, STAGGER_CAP) } as CSSProperties}
        onPointerEnter={(e) => e.pointerType !== 'touch' && setOpen(true)}
        onPointerLeave={(e) => e.pointerType !== 'touch' && setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => {
          setOpen(true)
          onClick?.()
        }}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      >
        {children}
      </Hit>
      {open &&
        createPortal(
          <div ref={box} id={id} role="tooltip" style={{ left: 0, top: 0, visibility: 'hidden' }} className={`fixed z-50 pointer-events-none w-max ${TOOLTIP_SURFACE} p-3 enter-card [--enter-duration:120ms]`}>
            {tip}
          </div>,
          document.body,
        )}
    </>
  )
}
