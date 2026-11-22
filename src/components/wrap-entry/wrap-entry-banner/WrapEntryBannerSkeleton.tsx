import { Skeleton } from '@/components/ui/Skeleton'
import { BANNER_COVERS, BANNER_FRAME, BANNER_PANEL } from './wrapEntryBannerStyles'

/** The banner's room while its figures are read: the same frame, panel, kicker, title, line, buttons and cover row. */
export default function WrapEntryBannerSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={`${BANNER_FRAME} m-3`}>
      <div className={BANNER_PANEL}>
        <div className="flex flex-col gap-3 min-w-0 flex-1">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-9 w-3/4 max-w-md" />
          <Skeleton className="h-4 w-full max-w-lg" />
          <div className="flex gap-3 mt-1">
            <Skeleton radius="button" className="h-12 w-36" />
            <Skeleton radius="button" className="h-12 w-24" />
          </div>
        </div>
        <Skeleton radius="tile" className={`${BANNER_COVERS} w-full lg:w-[40%] shrink-0`} />
      </div>
    </div>
  )
}
