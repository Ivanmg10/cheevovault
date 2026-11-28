'use client'

import { useLanguage } from '@/context/LanguageContext'
import { useWrapEntry } from '@/context/WrapEntryContext'
import { useStorageValue } from '@/hooks/useStorageValue'
import { wrapStyle, wrapYear } from '@/utils/wrap'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import Button from '@/components/ui/Button'
import Kicker from '@/components/ui/Kicker'
import WrapBannerYear from '../wrap-banner-year/WrapBannerYear'
import WrapEntryBannerSkeleton from './WrapEntryBannerSkeleton'
import { BANNER_FRAME, BANNER_PANEL, BANNER_WASH, BANNER_YEAR } from './wrapEntryBannerStyles'

/**
 * The home's banner for the wrap, above the content from 25 December to 6 January (or with the preview on): the year's
 * figures, the year itself in big, its digits filled with covers of the year (a fresh handful each visit, from the games with
 * 25 unlocks or more and the ones finished: `WrapBannerYear`, the canvas's "El año gigante"), "See your year" (or "Back to your year" once the
 * story is seen) and "Not now", which hides it for this browser session only and never touches the account. It holds its room while
 * the status is read and takes none when there is nothing to show (no wrap yet, outside the window, dismissed). Framed by the year's gradient.
 */
export default function WrapEntryBanner() {
  const { T, lang } = useLanguage()
  const { year, status, isLoading } = useWrapEntry()
  const [dismissed, setDismissed] = useStorageValue(year === null ? null : `wrap-banner-dismissed:${year}`, 'session')
  const colours = year === null ? null : wrapYear(year)
  // `undefined` while the browser's storage is not read yet: nothing is drawn before we know it was not dismissed.
  if (year === null || !colours || dismissed !== null) return null
  if (!status) return isLoading ? <WrapEntryBannerSkeleton label={T.wrap.loading} /> : null
  if (!status.ready || !status.figures) return null

  const { achievements, games, finished, covers } = status.figures
  const line = fill(T.wrap.entry.figures, {
    achievements: plural(achievements, T.plurals.achievements, lang),
    games: plural(games, T.plurals.games, lang),
    finished: plural(finished, T.wrap.entry.finished, lang),
  })

  return (
    <section aria-labelledby="wrap-banner-title" className={`${BANNER_FRAME} m-3 enter-card`} style={wrapStyle(colours)}>
      <div className={BANNER_PANEL} style={BANNER_WASH}>
        <div className="relative z-10 flex flex-col gap-2.5 min-w-0 lg:max-w-[40%]">
          <Kicker tone="accent" size="md">{T.wrap.entry.kicker}</Kicker>
          <h2 id="wrap-banner-title" className="font-display italic font-extrabold leading-[0.95] pr-2 text-[clamp(1.875rem,2.8vw,2.75rem)]">
            <span className="sr-only">{year} </span>
            {T.wrap.entry.title}
          </h2>
          <p className="text-[0.9375rem] leading-normal text-text-secondary max-w-xl">
            {line} {T.wrap.entry.note}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
            <Button href={`/wrap/${year}`} size="lg">{status.seen ? T.wrap.entry.again : T.wrap.entry.see}</Button>
            <Button variant="quiet" size="lg" onClick={() => setDismissed('1')}>{T.wrap.entry.dismiss}</Button>
          </div>
        </div>
        <WrapBannerYear year={year} arts={covers.flatMap((c) => (c.art ? [c.art] : []))} className={`relative ${BANNER_YEAR}`} />
      </div>
    </section>
  )
}
