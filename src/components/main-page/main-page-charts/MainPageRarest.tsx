'use client'

import { useMemo } from 'react'
import { IconSparkles } from '@tabler/icons-react'
import { RecentAchievement } from '@/types/types'
import type { SteamRecentAchievement } from '@/types/steam'
import type { PsnRecentTrophy } from '@/types/psn'
import type { XboxRecentAchievement } from '@/types/xbox'
import { gameHref } from '@/utils/gameRef'
import { psnTrophyAnchor } from '@/utils/psnTitles'
import { xboxAchievementAnchor } from '@/utils/xboxTitles'
import { useLanguage } from '@/context/LanguageContext'
import { steamAchievementAnchor } from '@/utils/steamTitles'
import MainPageRarestTile from './main-page-rarest-tile/MainPageRarestTile'
import { Skeleton } from '@/components/ui/Skeleton'
import EmptyState from '@/components/empty-state/EmptyState'
import { useSubject } from '@/context/SubjectContext'
import { decimal } from '@/utils/utils'
import { raBadgeUrl } from '@/utils/raAssets'
import Kicker from '@/components/ui/Kicker'

/** Two rows of four, four of two on a phone. */
const SHOWN = 8

type Row = { key: string; href: string; imageUrl?: string; title: string; subtitle: string; stat: string; unit: string }

/**
 * The rarest recent unlocks from every platform. RA ranks by TrueRatio,
 * Steam, PSN and Xbox by the share of players who have it — they do not compare
 * (different player bases), so the list takes each platform's rarest in turn,
 * each with its own measure. A shelf of tiles, the badge first.
 */
export default function MainPageRarest({
  achievements,
  steamAchievements = [],
  psnTrophies = [],
  xboxAchievements = [],
  isLoading,
}: {
  achievements: RecentAchievement[]
  steamAchievements?: SteamRecentAchievement[]
  psnTrophies?: PsnRecentTrophy[]
  xboxAchievements?: XboxRecentAchievement[]
  isLoading?: boolean
}) {
  const { T, lang } = useLanguage()
  const subject = useSubject()
  const rows = useMemo(() => {
    const ra: Row[] = achievements
      .filter((a) => a.TrueRatio !== undefined && a.TrueRatio > a.Points)
      .sort((a, b) => (b.TrueRatio ?? 0) - (a.TrueRatio ?? 0))
      .map((a) => ({
        key: `ra:${a.AchievementID}`,
        href: a.GameID ? gameHref('ra', a.GameID, subject) : '#',
        imageUrl: raBadgeUrl(a.BadgeName),
        title: a.Title,
        subtitle: a.GameTitle,
        stat: String(a.TrueRatio),
        unit: T.profileStats.truePoints,
      }))
    const steam: Row[] = steamAchievements
      .filter((a): a is SteamRecentAchievement & { globalPct: number } => typeof a.globalPct === 'number')
      .sort((a, b) => a.globalPct - b.globalPct)
      .map((a) => ({
        key: `steam:${a.appId}:${a.apiname}`,
        href: `${gameHref('steam', a.appId, subject)}#${steamAchievementAnchor(a.apiname)}`,
        imageUrl: a.badgeUrl || undefined,
        title: a.title,
        subtitle: a.gameTitle,
        stat: `${decimal(a.globalPct, lang)}%`,
        unit: T.cards.steamRarityLabel,
      }))
    const psn: Row[] = psnTrophies
      .filter((t): t is PsnRecentTrophy & { rarity: number } => typeof t.rarity === 'number')
      .sort((a, b) => a.rarity - b.rarity)
      .map((t) => ({
        key: `psn:${t.gameId}:${t.trophyId}`,
        href: `${gameHref('psn', t.gameId, subject)}#${psnTrophyAnchor(t.trophyId)}`,
        imageUrl: t.iconUrl || undefined,
        title: t.name,
        subtitle: t.gameTitle,
        stat: `${decimal(t.rarity, lang)}%`,
        unit: T.cards.steamRarityLabel,
      }))
    const xbox: Row[] = xboxAchievements
      .filter((a): a is XboxRecentAchievement & { rarity: number } => typeof a.rarity === 'number')
      .sort((a, b) => a.rarity - b.rarity)
      .map((a) => ({
        key: `xbox:${a.gameId}:${a.achievementId}`,
        href: `${gameHref('xbox', a.gameId, subject)}#${xboxAchievementAnchor(a.achievementId)}`,
        imageUrl: a.iconUrl || undefined,
        title: a.name,
        subtitle: a.gameTitle,
        stat: `${decimal(a.rarity, lang)}%`,
        unit: T.cards.steamRarityLabel,
      }))
    const lists = [ra, steam, psn, xbox]
    const merged: Row[] = []
    for (let i = 0; merged.length < SHOWN && lists.some((l) => i < l.length); i++) {
      for (const list of lists) if (i < list.length && merged.length < SHOWN) merged.push(list[i])
    }
    return merged
  }, [achievements, steamAchievements, psnTrophies, xboxAchievements, T, lang, subject])

  const shelf = 'grid grid-cols-2 sm:grid-cols-4 gap-2.5'

  if (isLoading) {
    return (
      <div aria-busy="true" className="flex flex-col gap-3 flex-1">
        <Skeleton className="h-4 w-40" />
        <div className={shelf}>
          {Array.from({ length: SHOWN }, (_, i) => (
            <Skeleton key={i} radius="tile" className="h-[9.5rem]" />
          ))}
        </div>
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col gap-2 h-full">
        <Kicker>{T.cards.rarestUnlocks}</Kicker>
        <EmptyState
          icon={<IconSparkles className="w-6 h-6" />}
          title={T.cards.noRarityData}
          subtitle={T.cards.noRarityDataSub}
          size="compact"
          className="flex-1"
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 flex-1">
      <Kicker>{T.cards.rarestUnlocks}</Kicker>
      <ul className={`${shelf} enter-cards`}>
        {rows.map(({ key, ...row }) => (
          <MainPageRarestTile key={key} {...row} />
        ))}
      </ul>
    </div>
  )
}
