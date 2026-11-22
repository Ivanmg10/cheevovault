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
 * It is drawn at the streak tag's size (24 px high), one `SLANT_PLATE`: the year's pair as a soft tint
 * and a 1px edge (`wrap-tag`). A 1.5px gradient frame made of two slanted plates aliased into jagged edges. Nothing until the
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
      <span aria-hidden="true" className={`${SLANT_PLATE} before:wrap-tag inline-flex items-center gap-1 h-[1.5rem] px-2 text-xs font-extrabold tabular-nums whitespace-nowrap text-wrap-ink`}>
        {fresh && <span className="size-1.5 rounded-full bg-wrap-gradient animate-pulse motion-reduce:animate-none" />}
        <span className="sm:hidden">{year}</span>
        <span className="hidden sm:inline">{fill(T.wrap.entry.seal, { year })}</span>
      </span>
    </Link>
  )
}
