import type { AchievementLayout } from '@/components/achievement-view-toggle/AchievementViewToggle'
import { Skeleton } from '@/components/ui/Skeleton'
import GameInfoSkeletonMosaic from './game-info-skeleton-mosaic/GameInfoSkeletonMosaic'

const ROWS = 10
export const MOSAIC_SKELETON_TILES = 60

/**
 * The achievement table while it loads: rows shaped like the real ones
 * (badge, title and description, the numbers on the right), so the page
 * keeps its shape when they fill. Decoration only.
 */
export default function GameInfoSkeletonTable({
  rows = ROWS,
  layout = 'table',
  count,
}: {
  rows?: number
  layout?: AchievementLayout
  count?: number
}) {
  const tabs = [14, 18, 20].map((w, i) => (
    <Skeleton key={i} className="h-3.5" style={{ width: `${w * 0.25}rem` }} />
  ))

  return (
    <div aria-hidden="true" className="w-full px-4 sm:px-8 lg:px-14 mt-7 mb-7">
    <div className="bg-bg-card rounded-card ring-1 ring-ink/[0.06] p-4 sm:p-6 flex flex-col gap-1">
      {layout === 'mosaic' ? (
        <div className="flex items-end justify-between gap-4 h-11 pb-2 mb-2 shadow-hairline-b">
          <div className="flex gap-4">{tabs}</div>
          <div className="hidden lg:flex items-center gap-2.5 self-center">
            <Skeleton radius="field" className="h-10 w-64" />
            <Skeleton radius="field" className="h-10 w-36" />
            <Skeleton radius="button" className="h-10 w-52" />
          </div>
        </div>
      ) : (
        <div className="flex gap-4 h-11 items-end pb-2 mb-2 shadow-hairline-b">{tabs}</div>
      )}
      {layout === 'mosaic' ? (
        <GameInfoSkeletonMosaic count={count && count > 0 ? count : MOSAIC_SKELETON_TILES} />
      ) : Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-3 py-2.5 shadow-hairline-b-soft">
          <Skeleton radius="tile" className="w-[3.25rem] h-[3.25rem] shrink-0" />
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-2.5 w-1/4" />
          </div>
          <div className="hidden md:flex items-center gap-10 shrink-0">
            {[0, 1, 2, 3].map((c) => (
              <Skeleton key={c} className="h-3 w-12" />
            ))}
          </div>
        </div>
      ))}
    </div>
    </div>
  )
}
