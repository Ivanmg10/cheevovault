'use client'

import { useState } from 'react'
import { useGroups } from '@/hooks/useGroups'
import { ChartCard } from '@/components/ui/ChartCard'
import { SectionFallback } from '@/components/ui/SectionFallback'
import MainPageGroups from '@/components/main-page/main-page-charts/MainPageGroups'
import MainPageGroupFeature from '@/components/main-page/main-page-group-feature/MainPageGroupFeature'
import MainPageGroupsSectionSkeleton from './main-page-groups-section-skeleton/MainPageGroupsSectionSkeleton'

/** One shared read for the selected group on the left and the list on the right. */
export default function MainPageGroupsSection() {
  const { groups, isLoading, error, createGroup, updateGroup, fetchGroups } = useGroups()
  const [picked, setPicked] = useState<number | null>(null)
  // The pick only counts while that group still exists (it may have just been deleted).
  const featured = groups.find((g) => g.id === picked) ?? groups[0] ?? null

  function handleCreated(id: number) {
    setPicked(id)
    fetchGroups()
  }

  if (isLoading) return <MainPageGroupsSectionSkeleton />

  // A failed read is not "no groups": offer to try again instead of the empty section.
  if (error && groups.length === 0) {
    return (
      <ChartCard>
        <SectionFallback error onRefresh={fetchGroups}>
          <div className="min-h-24" />
        </SectionFallback>
      </ChartCard>
    )
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
      {featured && (
        <ChartCard className="xl:col-span-2">
          <MainPageGroupFeature key={featured.id} group={featured} onChanged={fetchGroups} onEdit={(data) => updateGroup(featured.id, data)} />
        </ChartCard>
      )}
      <ChartCard className={featured ? '' : 'xl:col-span-3'}>
        <MainPageGroups groups={groups} isLoading={isLoading} createGroup={createGroup} selectedId={featured?.id ?? null} onSelect={setPicked} onCreated={handleCreated} />
      </ChartCard>
    </div>
  )
}
