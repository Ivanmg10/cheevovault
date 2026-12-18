'use client'

import { useLanguage } from '@/context/LanguageContext'
import { useAchievementLayout } from '@/hooks/useAchievementLayout'
import GameInfoSkeletonTable from '@/components/game-info-skeleton/game-info-skeleton-table/GameInfoSkeletonTable'

/** What holds a game page's table's place while its achievements or trophies load. */
export default function GameTableLoading({ followLayout = false, count }: { followLayout?: boolean, count?: number }) {
  const { T } = useLanguage()
  const [layout] = useAchievementLayout()
  return (
    <div role="status" aria-busy="true" className="w-full flex flex-col items-center">
      <span className="sr-only">{T.loadingPage.game}</span>
      <GameInfoSkeletonTable layout={followLayout ? layout : 'table'} count={count} />
    </div>
  )
}
