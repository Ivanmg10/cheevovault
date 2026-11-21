'use client'

import { IconGift } from '@tabler/icons-react'
import EmptyState from '@/components/empty-state/EmptyState'
import ErrorRetry from '@/components/ui/ErrorRetry'
import { useLanguage } from '@/context/LanguageContext'
import { useWrap } from '@/hooks/useWrap'
import { wrapStyle, wrapYear } from '@/utils/wrap'
import WrapPageBody from './wrap-page-body/WrapPageBody'
import WrapPageSkeleton from './wrap-page-skeleton/WrapPageSkeleton'

/**
 * A player's wrap of a year, the page every visit after the first opens: the whole year top to bottom, read from the snapshot
 * built ahead (never a platform). It wears its year's colour pair (`.wrap-root`, `wrapStyle`): kickers, marks, bars and
 * buttons of the library take the year's ink as their accent, while platforms and streaks keep their own colours.
 * Before the snapshot exists it says so, and a failed read can be asked again.
 */
export default function WrapPage({ year }: { year: number }) {
  const { T } = useLanguage()
  const { wrap, isLoading, notReady, error, refetch } = useWrap(year)
  const style = wrapYear(year)

  let body
  if (isLoading) body = <WrapPageSkeleton />
  else if (notReady) body = <EmptyState icon={<IconGift className="w-7 h-7" />} title={T.wrap.notReady} subtitle={T.wrap.notReadyHint} className="min-h-[60vh]" />
  else if (error || !wrap) body = <ErrorRetry message={T.wrap.loadError} retryLabel={T.wrap.retry} onRetry={refetch} className="m-4 sm:m-8" />
  else body = <WrapPageBody snapshot={wrap.data} />

  return (
    <div className="wrap-root bg-bg-main text-text-main min-h-full" style={style ? wrapStyle(style) : undefined}>
      {body}
    </div>
  )
}
