'use client'

import { useLanguage } from '@/context/LanguageContext'
import { useWrapEntry } from '@/context/WrapEntryContext'
import { useStorageValue } from '@/hooks/useStorageValue'
import { wrapStyle, wrapYear } from '@/utils/wrap'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import Button from '@/components/ui/Button'
import Kicker from '@/components/ui/Kicker'
import WrapCoverStrip from '@/components/wrap-page/wrap-cover-strip/WrapCoverStrip'
import WrapEntryBannerSkeleton from './WrapEntryBannerSkeleton'
import { BANNER_COVER_BOX, BANNER_COVERS, BANNER_FRAME, BANNER_PANEL } from './wrapEntryBannerStyles'

/**
 * The home's banner for the wrap, above the content from 25 December to 6 January (or with the preview on): the year's
 * figures, covers of the year (a fresh handful each visit, from the games with 25 unlocks or more and the ones finished), "See your year" (or "Back to your year" once the story is seen) and "Not now", which
 * hides it for this browser session only and never touches the account. It holds its room while the status is read and takes
 * none when there is nothing to show (no wrap yet, outside the window, dismissed). Framed by the year's gradient, the panel
 * washed in it and glowing behind the covers, which are the banner's picture and fade into it (the owner found the first version plain, 2026-11-22).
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
      <div className={BANNER_PANEL}>
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-wrap-gradient opacity-[0.09]" />
        <div aria-hidden="true" className="absolute inset-y-0 right-0 w-full lg:w-3/5 -z-10 opacity-30 bg-[radial-gradient(ellipse_at_75%_50%,var(--wrap-a),transparent_65%)]" />
        <div className="relative z-10 flex flex-col gap-2.5 min-w-0 flex-1 lg:max-w-[46%]">
          <Kicker tone="accent" size="md">{T.wrap.entry.kicker}</Kicker>
          <h2 id="wrap-banner-title" className="font-display italic font-extrabold leading-[0.95] pr-2 text-[clamp(1.875rem,2.8vw,2.75rem)]">
            {fill(T.wrap.entry.title, { year })}
          </h2>
          <p className="text-[0.9375rem] leading-normal text-text-secondary max-w-xl">
            {line} {T.wrap.entry.note}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
            <Button href={`/wrap/${year}`} size="lg">{status.seen ? T.wrap.entry.again : T.wrap.entry.see}</Button>
            <Button variant="quiet" size="lg" onClick={() => setDismissed('1')}>{T.wrap.entry.dismiss}</Button>
          </div>
        </div>
        {covers.length > 0 && (
          <div className={BANNER_COVER_BOX}>
            <WrapCoverStrip games={covers.map((c) => ({ ...c, title: '' }))} height={BANNER_COVERS} justify="justify-start lg:justify-end" />
          </div>
        )}
      </div>
    </section>
  )
}
