'use client'

import { Skeleton } from '@/components/ui/Skeleton'
import { SURFACE } from '@/components/ui/surface'
import { useLanguage } from '@/context/LanguageContext'
import { WRAP_PAGE } from '../wrapStyles'

/**
 * The wrap page on its way: the real page's boxes (the title and its line, the year's covers, the first act's head and its
 * first cards) in the same column and gutters, so the content lands without a jump. Announced as one status.
 */
export default function WrapPageSkeleton() {
  const { T } = useLanguage()
  return (
    <div role="status" aria-busy="true" aria-label={T.wrap.loading} className={WRAP_PAGE}>
      <div className="grid gap-6 lg:gap-12 lg:grid-cols-2 items-center">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-1.5 w-24" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-[clamp(3.5rem,7.4vw,8.5rem)] w-4/5" />
          <Skeleton className="h-6 w-full max-w-prose" />
        </div>
        <div className="flex flex-wrap items-end justify-center gap-2.5">
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} radius="tile" className="h-[clamp(6rem,9vw,10rem)] aspect-[3/4]" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-[clamp(2.5rem,4.4vw,4.5rem)] w-64 max-w-full" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5 items-stretch">
          <div className={`${SURFACE} xl:col-span-2 p-5 sm:p-7 flex flex-col gap-4`}>
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-[clamp(4.5rem,11vw,10rem)] w-3/5 max-w-xl" />
            <Skeleton className="h-6 w-80 max-w-full" />
            <div className="mt-2 pt-5 shadow-hairline-t grid grid-cols-2 gap-x-8 max-w-4xl">
              <Skeleton className="h-[clamp(2.5rem,5vw,5rem)] w-24" />
              <Skeleton className="h-[clamp(2.5rem,5vw,5rem)] w-24" />
            </div>
          </div>
          <div className={`${SURFACE} xl:col-span-2 p-5 sm:p-7 flex flex-col gap-4`}>
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-[clamp(1.75rem,3.4vw,3.5rem)] w-2/3 max-w-2xl" />
            <div className="flex flex-wrap gap-6">
              <Skeleton radius="tile" className="h-[clamp(11rem,24vw,24rem)] aspect-[3/4]" />
              <div className="flex-1 basis-72 flex flex-col gap-3">
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
