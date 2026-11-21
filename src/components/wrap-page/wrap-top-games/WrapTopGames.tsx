'use client'

import type { ReactNode } from 'react'
import DataBar from '@/components/ui/DataBar'
import type { GameSource } from '@/types/game'
import type { WrapGame } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'
import WrapCover from '../wrap-cover/WrapCover'

export type WrapTopRow = { game: WrapGame; /** The figure at the end of the row ("121", "46 h"). */ value: string; share: number; sub: ReactNode }

/**
 * A platform's ranked games ("Most achievements" on RA, "Most played" on Steam and PlayStation): a rank in the display
 * italic, the cover at its ratio, the name, a line under it, a bar for how it compares with the first, and the figure.
 */
export default function WrapTopGames({ source, kicker, title, rows }: { source: GameSource; kicker: string; title: string; rows: WrapTopRow[] }) {
  return (
    <WrapBlock source={source} kicker={kicker} title={title}>
      <ol className="enter-rows grid gap-x-12 gap-y-3 xl:grid-cols-2">
        {rows.map((row, i) => (
          <li key={row.game.id} className="grid grid-cols-[1.5rem_auto_minmax(0,1fr)_auto] items-center gap-x-3">
            <span aria-hidden="true" className="font-display italic font-extrabold text-xl sm:text-2xl text-text-secondary text-right">{i + 1}</span>
            <WrapCover game={row.game} className="h-14 sm:h-16 uhd:h-24" />
            <span className="flex flex-col gap-1 min-w-0">
              <span className="line-clamp-2 text-[0.9375rem] sm:text-base font-bold leading-tight">{row.game.title}</span>
              <span className="text-xs text-text-secondary flex flex-wrap items-center">{row.sub}</span>
              <DataBar share={row.share} track grow tone={i === 0 ? 'accent' : 'muted'} className="h-1.5" />
            </span>
            <span className="font-display italic font-extrabold text-2xl sm:text-3xl leading-none tabular-nums pr-1">{row.value}</span>
          </li>
        ))}
      </ol>
    </WrapBlock>
  )
}
