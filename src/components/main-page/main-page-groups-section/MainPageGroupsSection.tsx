'use client'

import { useState } from 'react'
import { useGroups } from '@/hooks/useGroups'
import { ChartCard } from '@/components/ui/ChartCard'
import { SectionFallback } from '@/components/ui/SectionFallback'
import Link from 'next/link'
import { IconArrowRight, IconFolder } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import Tabs, { tabIds } from '@/components/ui/Tabs'
import EmptyState from '@/components/empty-state/EmptyState'
import MainPageGroupsNew from './main-page-groups-new/MainPageGroupsNew'
import MainPageGroupFeature from '@/components/main-page/main-page-group-feature/MainPageGroupFeature'
import MainPageGroupsSectionSkeleton from './main-page-groups-section-skeleton/MainPageGroupsSectionSkeleton'

/** One group at a time, initially the first in the user's order. Creation selects the new tab. */
export default function MainPageGroupsSection() {
  const { T } = useLanguage()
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
    <ChartCard className="h-auto!">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 shadow-hairline-b pb-2">
        {featured && (
          <Tabs<string>
            id="home-groups"
            aria-label={T.groups.title}
            size="md"
            value={String(featured.id)}
            onChange={(v) => setPicked(Number(v))}
            className="min-w-0 flex-1 max-sm:basis-full"
            tabs={groups.map((g) => ({
              value: String(g.id),
              label: g.title,
              icon: <IconFolder size={16} aria-hidden="true" />,
              count: g.total_possible > 0 ? Math.min(100, Math.round((g.total_awarded / g.total_possible) * 100)) + '%' : undefined,
            }))}
          />
        )}
        <MainPageGroupsNew groups={groups} createGroup={createGroup} onCreated={handleCreated} />
        <Link href="/groups" className="text-sm font-medium text-accent hover:underline rounded focus-ring">
          {T.groups.viewAll} <IconArrowRight size={16} className="inline" aria-hidden="true" />
        </Link>
      </div>
      {featured ? (
        <div
          role="tabpanel"
          id={tabIds('home-groups', String(featured.id)).panel}
          aria-labelledby={tabIds('home-groups', String(featured.id)).tab}
        >
          <MainPageGroupFeature key={featured.id} group={featured} onChanged={fetchGroups} onEdit={(data) => updateGroup(featured.id, data)} />
        </div>
      ) : (
        <EmptyState icon={<IconFolder aria-hidden="true" />} title={T.groups.noGroups} subtitle={T.groups.noGroupsSub} size="compact" />
      )}
    </ChartCard>
  )
}
