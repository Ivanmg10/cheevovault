'use client'

import { useMemo, useState } from 'react'
import type { GameSource } from '@/types/game'
import { useLanguage } from '@/context/LanguageContext'
import { useCollectionData } from '@/hooks/useCollectionData'
import { useCollectionFirsts } from '@/hooks/useCollectionFirsts'
import { useCollectionCharts } from '@/hooks/useCollectionCharts'
import { localDay } from '@/utils/dates'
import { wallArt } from '@/utils/coverArt'
import { calendarRows, growthByMonth, longestGap, monthRun, paceOf, spans, weekdayCounts, yearCounts } from '@/utils/collectionStats'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { fill, listOf } from '@/utils/wrapText'
import CollectionCard from './collection-card/CollectionCard'
import { SectionFallback } from '@/components/ui/SectionFallback'
import Button from '@/components/ui/Button'
import Notice from '@/components/ui/Notice'
import CollectionNumbers from '@/components/main-page/main-page-collection/collection-numbers/CollectionNumbers'
import CollectionHero from './collection-hero/CollectionHero'
import CollectionCalendar from './collection-calendar/CollectionCalendar'
import CollectionPace from './collection-pace/CollectionPace'
import CollectionGrowth from './collection-growth/CollectionGrowth'
import CollectionWeekday from './collection-weekday/CollectionWeekday'
import CollectionGaps from './collection-gaps/CollectionGaps'
import CollectionSpan from './collection-span/CollectionSpan'
import CollectionCharts from './collection-charts/CollectionCharts'
import CollectionAllGames from './collection-all-games/CollectionAllGames'
import CollectionPageSkeleton, { COLLECTION_FRAME } from './collection-page-skeleton/CollectionPageSkeleton'

/**
 * `/coleccion`, the player's own page for the games at 100 %: the latest one in big, the numbers behind the
 * collection (the home's strip), when they finish games (a year by month calendar, this year's pace, how the
 * collection grew, the weekday, the gaps and the streaks, how long each took), seven charts (the hours each took, the hardest, the time of day, the console, the platform of each year, the months, the age of the game) and every game in their order, by
 * year or by month. Private, and built from what the home already reads: the finished games are `perfectGames.ts`'s.
 * It lands whole, once every linked platform is in.
 */
export default function CollectionPage() {
  const [platform, setPlatform] = useState<GameSource | null>(null)
  const [today] = useState(() => localDay(new Date()))
  const { T, lang } = useLanguage()
  const data = useCollectionData(platform)
  const firsts = useCollectionFirsts()
  const year = +today.slice(0, 4)

  const { dated } = data
  const rows = useMemo(() => calendarRows(dated, year), [dated, year])
  const years = useMemo(() => yearCounts(dated, year), [dated, year])
  const pace = useMemo(() => paceOf(dated, today), [dated, today])
  const points = useMemo(() => growthByMonth(dated, today), [dated, today])
  const weekdays = useMemo(() => weekdayCounts(dated), [dated])
  const gap = useMemo(() => longestGap(dated), [dated])
  const months = useMemo(() => monthRun(dated), [dated])
  const taken = useMemo(() => spans(dated, firsts.firsts), [dated, firsts.firsts])
  const charts = useCollectionCharts(data, year)
  const arts = useMemo(() => data.ordered.flatMap((g) => wallArt(g) ?? []), [data.ordered])

  if (data.isLoading) return <CollectionPageSkeleton />

  return (
    <div className={COLLECTION_FRAME}>
      <SectionFallback error={data.error} onRefresh={data.retry}>
        {data.failedSources.length > 0 && (
          <Notice tone="warning" action={<Button variant="secondary" size="sm" onClick={data.retry}>{T.collectionPage.partialRetry}</Button>}>
            {fill(T.collectionPage.partial, { platforms: listOf(data.failedSources.map((s) => PLATFORM_NAME[s]), lang) })}
          </Notice>
        )}
        <CollectionHero latest={data.latest} arts={arts} counts={data.counts} total={data.games.length} thisYear={pace.count} year={year} />

        <CollectionCard>
          <CollectionNumbers
            large
            awards={data.awards}
            steamGames={data.steamGames}
            psnGames={data.psnGames}
            xboxGames={data.xboxGames}
            selected={platform}
            onSelect={(s) => setPlatform((p) => p === s ? null : s)}
          />
        </CollectionCard>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <CollectionCard className="xl:col-span-2">
            <CollectionCalendar key={platform ?? 'all'} rows={rows} dated={dated} thisYear={year} thisMonth={+today.slice(5, 7) - 1} />
          </CollectionCard>
          <CollectionCard>
            <CollectionPace pace={pace} years={years} />
          </CollectionCard>
        </div>

        <CollectionCard>
          <CollectionGrowth points={points} dated={dated} />
        </CollectionCard>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <CollectionCard>
            <CollectionWeekday counts={weekdays} />
          </CollectionCard>
          <CollectionCard>
            <CollectionGaps gap={gap} run={months.run} months={months.months} since={months.since} />
          </CollectionCard>
          <CollectionCard>
            <CollectionSpan spans={taken} total={dated.length} isLoading={firsts.isLoading} error={firsts.error} onRetry={firsts.refetch} />
          </CollectionCard>
        </div>

        <CollectionCharts charts={charts} />

        <CollectionCard>
          {/* A failed read of the player's order must not pass for their order (the games would show in the default one). */}
          <SectionFallback error={data.orderError} onRefresh={data.retryOrder}>
            <CollectionAllGames games={data.ordered} allGames={data.allGames} platform={platform} dates={data.dates} order={data.order} onSaveOrder={data.saveOrder} />
          </SectionFallback>
        </CollectionCard>
      </SectionFallback>
    </div>
  )
}
