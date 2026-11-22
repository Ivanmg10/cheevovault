'use client'

import { useLanguage } from '@/context/LanguageContext'
import type { CollectionChartsData } from '@/hooks/useCollectionCharts'
import SectionHead from '@/components/ui/SectionHead'
import CollectionHours from '../collection-hours/CollectionHours'
import CollectionHardest from '../collection-hardest/CollectionHardest'
import CollectionHour from '../collection-hour/CollectionHour'
import CollectionConsoles from '../collection-consoles/CollectionConsoles'
import CollectionYearSplit from '../collection-year-split/CollectionYearSplit'
import CollectionMonths from '../collection-months/CollectionMonths'
import CollectionAge from '../collection-age/CollectionAge'
import { CHART_GRID, CHART_LAST } from './chartGrid'

/**
 * "More about your collection": seven cards, each its own look at the games at 100 % (the hours each took, the hardest,
 * what time of day, which console, which platform each year, which months, how old the game was). Cards of a row are one
 * height and their drawings take the room, so none has a blank inside. Two of them wait on a read of their own and keep
 * their boxes meanwhile.
 */
export default function CollectionCharts({ charts }: { charts: CollectionChartsData }) {
  const { T } = useLanguage()
  const { hoursRead, factsRead } = charts

  return (
    <section aria-labelledby="collection-charts-title" className="flex flex-col gap-3">
      <SectionHead id="collection-charts-title" title={T.collectionPage.charts.title} size="lg" className="enter-card" />
      <div className={CHART_GRID}>
        <CollectionHours hours={charts.hours} loading={hoursRead.isLoading} error={hoursRead.error} onRetry={hoursRead.refetch} />
        <CollectionHardest hardest={charts.hardest} loading={factsRead.isLoading} error={factsRead.error} onRetry={factsRead.refetch} />
        <CollectionHour slots={charts.slots} count={charts.count} />
        <CollectionConsoles consoles={charts.consoles} />
        <CollectionYearSplit years={charts.split} />
        <CollectionMonths months={charts.months} />
        <CollectionAge ages={charts.ages} loading={factsRead.isLoading} error={factsRead.error} onRetry={factsRead.refetch} className={CHART_LAST} />
      </div>
    </section>
  )
}
