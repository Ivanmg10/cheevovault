'use client'

import WrapPageSkeleton from '@/components/wrap-page/wrap-page-skeleton/WrapPageSkeleton'

/** The wrap's own skeleton while the route loads: in the root's colours (the year's pair needs the year, which the skeleton does not). */
export default function WrapLoading() {
  return (
    <div className="bg-bg-main text-text-main min-h-full">
      <WrapPageSkeleton />
    </div>
  )
}
