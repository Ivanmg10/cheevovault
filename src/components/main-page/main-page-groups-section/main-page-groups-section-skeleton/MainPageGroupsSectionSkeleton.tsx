import { ChartCard } from '@/components/ui/ChartCard'
import { Skeleton } from '@/components/ui/Skeleton'
import { GRID } from '../../main-page-group-feature/MainPageGroupFeature'

export default function MainPageGroupsSectionSkeleton() {
  return (
    <div aria-busy="true" aria-hidden="true">
      <ChartCard className="h-auto!">
        <div className="flex gap-4 overflow-hidden py-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-8 w-32 shrink-0" />)}
        </div>
        <Skeleton radius="card" className="h-28" />
        <Skeleton radius="tile" className="h-11" />
        <div className={GRID}>
          {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} radius="tile" className="aspect-square" />)}
        </div>
      </ChartCard>
    </div>
  )
}
