'use client'

import { useState } from 'react'
import { useFitAcross } from '@/hooks/useFitAcross'
import type { WrapArt } from '@/utils/wrapYear'
import WrapCover, { coverRatio } from '../wrap-cover/WrapCover'

/** The gap between covers, in px: the `gap-2.5` below, which the count is worked out with. */
const GAP = 10

const keyOf = (g: WrapArt) => `${g.source}:${g.id}`

/**
 * A row of covers: one shared height, each width from its own ratio, a fixed gap, one line. Each cover is shown whole at its
 * real ratio (reported as its picture loads; the expected one until then), and the row shows the first covers that fit its width
 * whole (measured, following the box and the ratios), so it never wraps, never cuts one and never leaves one alone on a second
 * line. Decorative: the games are named where they matter. `height` sets every cover's height, `justify` where the row sits.
 */
export default function WrapCoverStrip({ games, height, justify = 'justify-center' }: { games: WrapArt[]; height: string; justify?: 'justify-center' | 'justify-end' | 'justify-start' }) {
  const [natural, setNatural] = useState<Record<string, number>>({})
  const [ref, shown] = useFitAcross<HTMLUListElement>(games.map((g) => natural[keyOf(g)] ?? coverRatio(g)), GAP)
  return (
    <ul ref={ref} aria-hidden="true" className={`enter-rows flex flex-nowrap items-end gap-2.5 overflow-hidden min-w-0 ${justify}`}>
      {games.slice(0, shown).map((g) => (
        <li key={keyOf(g)} className="shrink-0">
          <WrapCover game={g} className={height} onRatio={(r) => setNatural((prev) => (prev[keyOf(g)] === r ? prev : { ...prev, [keyOf(g)]: r }))} />
        </li>
      ))}
    </ul>
  )
}
