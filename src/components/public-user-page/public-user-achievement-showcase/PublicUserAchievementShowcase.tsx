'use client'

import { IconTrophy } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import { useSubject } from '@/context/SubjectContext'
import { useShowcase } from '@/hooks/useShowcase'
import { SHOWCASE_MAX, showcaseKey } from '@/utils/showcase'
import { SectionFallback } from '@/components/ui/SectionFallback'
import SectionHead from '@/components/ui/SectionHead'
import EmptyState from '@/components/empty-state/EmptyState'
import { SHOWCASE_GRID, showcaseSlot } from '@/components/showcase-tile/showcaseLayout'
import ShowcaseTile from '@/components/showcase-tile/ShowcaseTile'
import { Skeleton } from '@/components/ui/Skeleton'

/**
 * Someone's achievement showcase on their public profile: the earned
 * achievements they chose to show, in their order, each opening their
 * progress in its game. Their pinned goals are theirs and are not shown.
 */
export default function PublicUserAchievementShowcase() {
  const { T } = useLanguage()
  const subject = useSubject()
  const { items, isLoading, error, retry } = useShowcase()

  return (
    <section aria-labelledby="public-showcase-title" className="flex flex-col gap-3">
      <SectionHead as="h3" size="lg" id="public-showcase-title" title={T.showcase.title} />
      {isLoading ? (
        <div aria-busy="true" className={SHOWCASE_GRID}>
          {Array.from({ length: SHOWCASE_MAX }, (_, i) => (
            <Skeleton key={i} radius="tile" className={showcaseSlot(i)} />
          ))}
        </div>
      ) : error ? (
        <SectionFallback error onRefresh={retry}>
          <p className="text-sm text-center py-6">{T.showcase.loadError}</p>
        </SectionFallback>
      ) : items.length === 0 ? (
        <EmptyState icon={<IconTrophy className="w-6 h-6" />} title={T.showcase.emptyPublic} size="compact" className="py-6" />
      ) : (
        <ul className={`${SHOWCASE_GRID} enter-cards`}>
          {items.map((item, i) => (
            <li key={showcaseKey(item)} className={showcaseSlot(i)}>
              <ShowcaseTile item={item} subject={subject} featured={i === 0} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
