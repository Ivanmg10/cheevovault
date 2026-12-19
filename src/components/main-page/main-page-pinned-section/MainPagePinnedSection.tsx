'use client'

import { ChartCard } from '@/components/ui/ChartCard'
import MainPagePinnedSectionAchievements from './main-page-pinned-section-achievements/MainPagePinnedSectionAchievements'
import { useLanguage } from '@/context/LanguageContext'
import MainPagePinnedGames, { PinnedGamesSkeleton } from '../main-page-pinned-games/MainPagePinnedGames'
import MainPagePinnedSectionShowcase from './main-page-pinned-section-showcase/MainPagePinnedSectionShowcase'

/**
 * Stats & Activity's Pinned section: the achievement showcase (what others see),
 * then the achievements to get (the user's own goals) and the pinned games.
 * Idle preload skips game rows until the first visit because each RA row reads progression.
 */
export default function MainPagePinnedSection({ gamesReady }: { gamesReady: boolean }) {
  const { T } = useLanguage()
  return (
    <>
      <ChartCard className="h-auto!">
        <MainPagePinnedSectionShowcase />
      </ChartCard>
      <ChartCard>
        <MainPagePinnedSectionAchievements />
      </ChartCard>
      <ChartCard>
        {gamesReady ? <MainPagePinnedGames /> : (
          <section aria-busy="true" className="flex flex-col gap-4">
            <h3 className="text-xl font-bold">{T.pinnedGames.title}</h3>
            <PinnedGamesSkeleton />
          </section>
        )}
      </ChartCard>
    </>
  )
}
