'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import ErrorRetry from '@/components/ui/ErrorRetry'
import { useLanguage } from '@/context/LanguageContext'
import { useWrap } from '@/hooks/useWrap'
import { wrapStyle, wrapYear } from '@/utils/wrap'
import WrapNotReady from './wrap-not-ready/WrapNotReady'
import WrapPageBody from './wrap-page-body/WrapPageBody'
import WrapPageSkeleton from './wrap-page-skeleton/WrapPageSkeleton'

// The story is only fetched when it opens (the first visit, or a replay): the page's own bundle does not carry it.
const WrapStory = dynamic(() => import('../wrap-story/WrapStory'), { loading: () => null })

/**
 * A player's wrap of a year: the story on the first visit (until `storySeenAt` is set), then the page, the whole year top to
 * bottom, every visit after; the page can play the story again, which marks nothing. Read from the snapshot built ahead
 * (never a platform). It wears its year's colour pair (`.wrap-root`, `wrapStyle`): kickers, marks, bars and
 * buttons of the library take the year's ink as their accent, while platforms and streaks keep their own colours.
 * Before the snapshot exists it says so (and, while the preview is on, offers to build it now), and a failed read can be asked again.
 */
export default function WrapPage({ year }: { year: number }) {
  const { T } = useLanguage()
  const { wrap, isLoading, notReady, preview, error, refetch } = useWrap(year)
  const style = wrapYear(year)
  const [replay, setReplay] = useState(false)
  const [closed, setClosed] = useState(false)

  let body
  if (isLoading) body = <WrapPageSkeleton />
  else if (notReady) body = <WrapNotReady year={year} preview={preview} onBuilt={refetch} />
  else if (error || !wrap) body = <ErrorRetry message={T.wrap.loadError} retryLabel={T.wrap.retry} onRetry={refetch} className="m-4 sm:m-8" />
  else if (style && (replay || (wrap.storySeenAt === null && !closed))) {
    body = (
      <WrapStory
        snapshot={wrap.data}
        year={style}
        replay={replay}
        onClose={() => {
          setClosed(true)
          setReplay(false)
        }}
      />
    )
  } else body = <WrapPageBody snapshot={wrap.data} onReplay={() => setReplay(true)} onRebuilt={refetch} />

  return (
    <div className="wrap-root bg-bg-main text-text-main min-h-full" style={style ? wrapStyle(style) : undefined}>
      {body}
    </div>
  )
}
