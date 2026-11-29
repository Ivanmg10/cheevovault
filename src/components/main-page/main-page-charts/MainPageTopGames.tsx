'use client'

import { useMemo } from 'react'
import { IconActivity } from '@tabler/icons-react'
import { RecentAchievement } from '@/types/types'
import type { GameSource } from '@/types/game'
import { useLanguage } from '@/context/LanguageContext'
import { achievementGameIconUrl } from '@/utils/utils'
import { gameHref } from '@/utils/gameRef'
import { GameListRow } from '@/components/ui/GameListRow'
import { SkeletonGameList } from '@/components/ui/SkeletonList'
import EmptyState from '@/components/empty-state/EmptyState'
import { useSubject } from '@/context/SubjectContext'
import { localDay, unlockDay } from '@/utils/dates'
import Kicker from '@/components/ui/Kicker'

/** Most achievements · last 30 days: the games of the platform picked at the top of the page with the most unlocks. */
export default function MainPageTopGames({ achievements, platform, isLoading }: { achievements: RecentAchievement[]; platform: GameSource; isLoading?: boolean }) {
  const { T } = useLanguage()
  const subject = useSubject()
  const data = useMemo(() => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 30)
    const cutoffStr = localDay(cutoff)

    const byGame = achievements
      .filter((a) => (a.Source ?? 'ra') === platform && unlockDay(a.Date) >= cutoffStr)
      .reduce((acc, a) => {
        // RA game ids and Steam appids share a number space: key by both.
        const key = `${a.Source ?? 'ra'}:${a.GameID}`
        if (!acc[key]) {
          acc[key] = { count: 0, name: a.GameTitle, href: gameHref(a.Source ?? 'ra', a.GameID, subject), icon: achievementGameIconUrl(a), console: a.ConsoleName }
        }
        acc[key].count++
        return acc
      }, {} as Record<string, { count: number; name: string; href: string; icon?: string; console?: string }>)

    return Object.values(byGame)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
  }, [achievements, platform, subject])

  if (isLoading) return <SkeletonGameList count={7} />

  if (data.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <Kicker>{T.cards.mostActiveGames}</Kicker>
        <EmptyState icon={<IconActivity className="w-6 h-6" />} title={T.cards.noData} size="compact" className="py-2" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 flex-1">
      <Kicker>{T.cards.mostActiveGames}</Kicker>
      <div className="flex flex-col gap-2 flex-1 enter-rows">
        {data.map(({ name, count, href, icon, console: con }) => (
          // The bar is each game against the busiest one, so the ranking reads at a glance.
          <GameListRow
            key={href}
            href={href}
            imageUrl={icon}
            title={name}
            subtitle={con}
            stat={String(count)}
            statLabel={T.lineChart.achievements}
            statClassName="text-accent"
            share={(count / data[0].count) * 100}
          />
        ))}
      </div>
    </div>
  )
}
