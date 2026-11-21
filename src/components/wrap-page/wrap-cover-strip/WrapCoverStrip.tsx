'use client'

import { useFitAcross } from '@/hooks/useFitAcross'
import type { WrapArt } from '@/utils/wrapYear'
import WrapCover, { coverRatio } from '../wrap-cover/WrapCover'

/** The gap between covers, in px: the `gap-2.5` below, which the count is worked out with. */
const GAP = 10

/**
 * A row of covers: one shared height, each width from its own ratio, a fixed gap, one line. It shows the first covers that
 * fit its width whole (measured, following the box), so it never wraps, never cuts one and never leaves one alone on a second
 * line. Decorative: the games are named where they matter. `height` sets every cover's height, `justify` where the row sits.
 */
export default function WrapCoverStrip({ games, height, justify = 'justify-center' }: { games: WrapArt[]; height: string; justify?: 'justify-center' | 'justify-end' | 'justify-start' }) {
  const [ref, shown] = useFitAcross<HTMLUListElement>(games.map(coverRatio), GAP)
  return (
    <ul ref={ref} aria-hidden="true" className={`enter-rows flex flex-nowrap items-end gap-2.5 overflow-hidden min-w-0 ${justify}`}>
      {games.slice(0, shown).map((g) => (
        <li key={`${g.source}:${g.id}`} className="shrink-0">
          <WrapCover game={g} className={height} />
        </li>
      ))}
    </ul>
  )
}
