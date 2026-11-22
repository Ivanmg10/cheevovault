'use client'

import { useLanguage } from '@/context/LanguageContext'
import { Skeleton } from '@/components/ui/Skeleton'
import { LineChartSkeleton } from '@/components/ui/ChartSkeleton'
import { CHART_GRID, CHART_LAST } from '../collection-charts/chartGrid'
import { COLLECTION_CARD } from '../collection-card/CollectionCard'
import { HERO, HERO_WASH } from '../collection-hero/CollectionHero'

/** The page's frame, shared by the page and its skeleton so nothing moves when the data lands. */
export const COLLECTION_FRAME = 'flex flex-col gap-4 px-3 py-4 w-full mx-auto'

const CARD = COLLECTION_CARD
const TILES = 24

function BarsSkeleton() {
  return (
    <div aria-hidden="true" className="h-32 flex items-end gap-2 shadow-hairline-b">
      {[40, 65, 30, 90, 55, 20, 75].map((h, i) => (
        <Skeleton key={i} radius="none" className="flex-1 max-w-11" style={{ height: `${h}%` }} />
      ))}
    </div>
  )
}

/**
 * The collection page while it loads, box for box: the hero with its title, figures and strip and the picture's
 * place, the numbers, the calendar beside this year, the growth line, the three small cards, the seven charts and the grid of games.
 * The page lands whole: nothing of it shows until every platform is in.
 */
export default function CollectionPageSkeleton() {
  const { T } = useLanguage()
  return (
    <div role="status" aria-busy="true" aria-label={T.collectionPage.title} className={COLLECTION_FRAME}>
      <section aria-hidden="true" className={`@container ${HERO}`} style={HERO_WASH}>
        <div className="grid grid-cols-1 @min-[52rem]:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="p-6 sm:p-[2.375rem] flex flex-col gap-4">
          <Skeleton className="h-4 w-14" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-[clamp(2.75rem,4.4vw,4.5rem)] w-3/4 max-w-sm" />
          </div>
          <div className="flex gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-12" />
                <Skeleton className="h-7 w-10" />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 mt-auto">
            <Skeleton className="h-3.5 w-20" />
            <div className="flex items-end gap-2.5 min-h-16">
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton key={i} radius="chip" className="h-16 w-12" />
              ))}
            </div>
          </div>
        </div>
        <div className="relative min-h-64 short:min-h-48 @min-[52rem]:min-h-[clamp(16rem,26vw,34rem)]">
          <div className="absolute inset-0 flex justify-center @min-[52rem]:justify-end">
            <Skeleton radius="none" className="h-full w-44 @min-[52rem]:w-[clamp(10rem,18vw,24rem)]" />
          </div>
        </div>
        </div>
      </section>

      <div aria-hidden="true" className={CARD}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-6 w-32" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-2 rounded-box bg-bg-main p-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className={`${CARD} xl:col-span-2`}>
          <Skeleton className="h-5 w-64 max-w-full" />
          <div className="flex flex-col gap-1">
            {Array.from({ length: 6 }, (_, y) => (
              <div key={y} className="grid grid-cols-[3rem_repeat(12,minmax(0,1fr))_2rem] gap-1 items-center">
                <Skeleton className="h-3.5 w-8" />
                {Array.from({ length: 12 }, (_, m) => (
                  <Skeleton key={m} radius="chip" className="h-6" />
                ))}
                <span />
              </div>
            ))}
          </div>
          <Skeleton className="h-3 w-40" />
        </div>
        <div className={CARD}>
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-16 w-40" />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-7 w-16" />
              </div>
            ))}
          </div>
          <div className="mt-auto"><BarsSkeleton /></div>
        </div>
      </div>

      <div aria-hidden="true" className={CARD}>
        <Skeleton className="h-5 w-56" />
        <div className="h-56">
          <LineChartSkeleton />
        </div>
      </div>

      <div aria-hidden="true" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className={CARD}>
            <Skeleton className="h-5 w-40" />
            {i === 0 ? <BarsSkeleton /> : Array.from({ length: 3 }, (_, r) => (
              <div key={r} className="flex flex-col gap-1.5">
                <Skeleton className="h-7 w-24" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            ))}
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="flex flex-col gap-3">
        <Skeleton className="h-5 w-56" />
        <div className={CHART_GRID}>
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className={`${CARD} ${i === 6 ? CHART_LAST : ''}`}>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-7 w-24" />
              <Skeleton radius="tile" className="flex-1 min-h-40" />
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-full" />
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className={CARD}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Skeleton className="h-5 w-32" />
          <Skeleton radius="button" className="h-8 w-60" />
        </div>
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} radius="chip" className="h-8 w-20" />
          ))}
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-x-2 gap-y-3">
          {Array.from({ length: TILES }, (_, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 p-1">
              <Skeleton radius="tile" className="w-14 h-14" />
              <Skeleton className="h-2.5 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
