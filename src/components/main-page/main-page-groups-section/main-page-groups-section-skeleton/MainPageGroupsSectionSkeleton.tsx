import { ChartCard } from '@/components/ui/ChartCard'
import { Skeleton } from '@/components/ui/Skeleton'
import { SkeletonRow } from '@/components/ui/SkeletonList'
import { GRID } from '../../main-page-group-feature/MainPageGroupFeature'

export default function MainPageGroupsSectionSkeleton() {
  return (
    <div aria-busy="true" aria-hidden="true" className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
      <ChartCard className="xl:col-span-2">
        <Skeleton radius="card" className="h-28" />
        <Skeleton radius="tile" className="h-11" />
        <div className={GRID}>
          {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} radius="tile" className="aspect-square" />)}
        </div>
      </ChartCard>
      <ChartCard>
        <Skeleton className="h-3 w-24" />
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }, (_, i) => <SkeletonRow key={i} icon="w-9 h-9" className="p-2 gap-2.5" />)}
        </div>
      </ChartCard>
    </div>
  )
}
