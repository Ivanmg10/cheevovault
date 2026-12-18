'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import ConcealedBadge from '@/components/concealed-badge/ConcealedBadge'
import RevealSecretButton from '@/components/reveal-secret-button/RevealSecretButton'
import type { FoldItemProps } from '@/components/ui/FoldList'

export const BADGE_SIZES = {
  40: { badge: 'w-10 h-10', img: 40 },
  48: { badge: 'w-12 h-12', img: 48 },
  56: { badge: 'w-14 h-14', img: 56 },
} as const

export const LARGE_BADGE_ROW = 'grid grid-cols-[repeat(auto-fill,3.5rem)] justify-between content-start gap-x-1.5 gap-y-2'

const BADGE_CLASS =
  'block rounded-box overflow-hidden shrink-0 transition-transform duration-100 hover:scale-110 focus-visible:scale-110 hover:z-10 relative focus-ring'

/**
 * One badge of a grid: the picture (greyed while locked, a stand-in when it has none or is secret), a ring
 * once earned, a button that opens the achievement's window, and the eye on a secret one.
 * The name is in its accessible label, so the colours are never the only cue.
 */
export default function BadgeGridBadge({
  onSelect,
  anchor,
  highlighted,
  label,
  ring,
  earned,
  iconUrl,
  size,
  figure,
  corner,
  eye,
  onShow,
  onHide,
  fold,
}: {
  /** Opens the achievement's window; none on a sample (the landing's). */
  onSelect?: () => void
  anchor?: string
  highlighted?: boolean
  label: string
  /** The ring an earned badge wears; none leaves it bare. */
  ring?: string
  earned: boolean
  /** Null: no picture to show. */
  iconUrl: string | null
  size: keyof typeof BADGE_SIZES
  figure?: ReactNode
  /** Over the badge's corner (RA's missable mark). */
  corner?: ReactNode
  eye?: { revealed: boolean; onToggle: () => void; labels: { reveal: string; conceal: string } }
  onShow: (x: number, y: number, delay?: number) => void
  onHide: () => void
  /** Past the cap: its entrance when the grid unfolds (`foldItem`). */
  fold?: FoldItemProps
}) {
  const dims = BADGE_SIZES[size]
  const badgeRing = highlighted ? 'ring-accent' : ring
  const props = {
    'aria-label': label,
    onMouseEnter: (e: React.MouseEvent) => onShow(e.clientX, e.clientY),
    onMouseLeave: onHide,
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect()
      onShow(r.right, r.top, 0)
    },
    onBlur: onHide,
    className: `${BADGE_CLASS} ${badgeRing ? `ring-2 ${badgeRing}` : ''} ${onSelect ? 'cursor-pointer' : ''}`,
  }
  const picture = iconUrl ? (
    <Image
      src={iconUrl}
      alt=""
      width={dims.img}
      height={dims.img}
      className={`${dims.badge} object-cover ${earned ? '' : 'grayscale opacity-40'}`}
      unoptimized
    />
  ) : (
    <ConcealedBadge sizeClass={dims.badge} dim={!earned} />
  )
  const content = (
    <>
      {picture}
      {corner}
    </>
  )

  return (
    <li
      {...fold}
      id={anchor}
      data-anchor={anchor}
      className={`relative group/badge scroll-mt-24${figure === undefined ? '' : ' flex flex-col items-center gap-1'}`}
    >
      <button
        type="button"
        {...props}
        onClick={() => {
          onHide()
          onSelect?.()
        }}
      >
        {content}
      </button>
      {figure !== undefined && <span className="text-xs font-bold leading-none tabular-nums">{figure}</span>}
      {/* Without hover, the invisible eye would intercept taps meant to open the badge. */}
      {eye && (
        <RevealSecretButton
          revealed={eye.revealed}
          onToggle={eye.onToggle}
          labels={eye.labels}
          className="z-20 w-8 h-8 opacity-0 group-hover/badge:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:hidden"
        />
      )}
    </li>
  )
}
