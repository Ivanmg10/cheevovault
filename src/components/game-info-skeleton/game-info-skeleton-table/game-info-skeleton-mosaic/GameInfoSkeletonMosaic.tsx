import { BADGE_SIZES, LARGE_BADGE_ROW } from '@/components/badge-grid/badge-grid-badge/BadgeGridBadge'
import { Skeleton } from '@/components/ui/Skeleton'

export default function GameInfoSkeletonMosaic({ count }: { count: number }) {
  return (
    <div className="flex flex-col gap-2.5">
      <Skeleton className="h-3.5 w-28" />
      <div className={LARGE_BADGE_ROW}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <Skeleton radius="tile" className={BADGE_SIZES[56].badge} />
            <Skeleton className="h-3 w-5" />
          </div>
        ))}
      </div>
    </div>
  )
}
