'use client'

import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { useWrapEntry } from '@/context/WrapEntryContext'
import { SLANT_PLATE } from '@/components/ui/shape'
import { wrapStyle, wrapYear } from '@/utils/wrap'
import { fill } from '@/utils/wrapText'

/**
 * The wrap's seal in the top bar (concept A, "El sello"): a slanted tag beside the level and the streak, framed by the year's
 * gradient, its text in the year's ink and, until the story is seen, a pulsing dot (still under reduced motion). It leans like
 * its neighbours because it is the player's own mark. "Your 2026" from `sm`, "2026" alone on a phone, where the bar has no room.
 * Its shape is `SLANT_PLATE` twice (the gradient, then the card inside it), so the text stays upright. Nothing until the
 * way in is open (its window, or the preview) and the player's wrap is ready. It carries its own year's colours
 * (`.wrap-root`), since it lives outside the wrap's page.
 */
export default function WrapSeal() {
  const { T } = useLanguage()
  const { year, status } = useWrapEntry()
  const colours = year === null ? null : wrapYear(year)
  if (year === null || !colours || !status?.ready) return null
  const fresh = !status.seen

  return (
    <Link
      href={`/wrap/${year}`}
      aria-label={fill(fresh ? T.wrap.entry.sealLabelNew : T.wrap.entry.sealLabel, { year })}
      className="wrap-root relative tap-target inline-flex shrink-0 rounded-tag transition-[filter] hover:brightness-125 focus-ring"
      style={wrapStyle(colours)}
    >
      <span aria-hidden="true" className={`${SLANT_PLATE} before:bg-wrap-gradient inline-flex p-[1.5px]`}>
        <span className={`${SLANT_PLATE} before:bg-bg-card inline-flex items-center gap-1.5 h-[1.625rem] sm:h-7 px-2.5 sm:px-3 text-[0.8125rem] font-extrabold tabular-nums whitespace-nowrap text-wrap-ink`}>
          {fresh && <span className="size-1.5 rounded-full bg-wrap-gradient animate-pulse motion-reduce:animate-none" />}
          <span className="sm:hidden">{year}</span>
          <span className="hidden sm:inline">{fill(T.wrap.entry.seal, { year })}</span>
        </span>
      </span>
    </Link>
  )
}
