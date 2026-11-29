'use client'

import { useMemo } from 'react'
import { IconClockHour4 } from '@tabler/icons-react'
import type { GameSource } from '@/types/game'
import { useLanguage } from '@/context/LanguageContext'
import { useSubject } from '@/context/SubjectContext'
import { useGamesData } from '@/context/GamesDataContext'
import { useSteamGamesData } from '@/context/SteamGamesDataContext'
import { usePsnGamesData } from '@/context/PsnGamesDataContext'
import { useRecentHours } from '@/hooks/useRecentHours'
import { formatPlaytime } from '@/utils/steamFeed'
import { gameHref } from '@/utils/gameRef'
import { raImageUrl } from '@/utils/raAssets'
import { formatDay } from '@/utils/dates'
import { GameListRow } from '@/components/ui/GameListRow'
import { SkeletonGameList } from '@/components/ui/SkeletonList'
import { SectionFallback } from '@/components/ui/SectionFallback'
import EmptyState from '@/components/empty-state/EmptyState'
import Kicker from '@/components/ui/Kicker'

/** The first day with hours per day kept (migration 050): before it a list can only be shorter than it will be. */
const HOURS_KEPT_FROM = '2026-11-21'
const TOP = 6
/** Below this many rows the card says why the list is short. */
const FEW = 5

type Row = { key: string; title: string; icon?: string; subtitle?: string; href: string; minutes: number }

/**
 * Most hours · last 30 days: the games the platform picked at the top of the page was played in most, from the
 * hours kept per day. Twin of "Most achievements": the same rows, the bar each game against the busiest. Only
 * games still in the visible library (hidden games and unticked consoles drop out); Xbox keeps no hours per day.
 */
export default function MainPageTopHours({ platform }: { platform: GameSource }) {
  const { T, lang } = useLanguage()
  const subject = useSubject()
  const { hours, isLoading: hoursLoading, error, refetch } = useRecentHours(platform !== 'xbox')
  const { all: raGames, isLoading: raLoading } = useGamesData()
  const { library: steamGames, libraryLoading: steamLoading } = useSteamGamesData()
  const { library: psnGames, libraryLoading: psnLoading } = usePsnGamesData()
  // Each hour is matched to a game of the library: the list is whole only once that is in too.
  const isLoading = hoursLoading || (platform === 'ra' ? raLoading : platform === 'steam' ? steamLoading : psnLoading)

  const rows = useMemo<Row[]>(() => {
    if (platform === 'xbox' || !hours) return []
    return hours[platform].flatMap((h): Row[] => {
      const base = { key: h.gameKey, minutes: h.minutes }
      if (platform === 'steam') {
        const g = steamGames.find((s) => s.id === Number(h.gameKey))
        return g ? [{ ...base, title: g.title, icon: g.imageIcon, subtitle: g.consoleName, href: gameHref('steam', g.id, subject) }] : []
      }
      if (platform === 'ra') {
        const g = raGames.find((r) => r.GameID === Number(h.gameKey))
        return g ? [{ ...base, title: g.Title, icon: raImageUrl(g.ImageIcon), subtitle: g.ConsoleName, href: gameHref('ra', g.GameID, subject) }] : []
      }
      // A played title can sit behind several trophy sets (a collection): the row is the title, linked to its set.
      const g = psnGames.find((p) => p.playedAs.includes(h.gameKey))
      return g ? [{ ...base, title: h.title ?? g.title, icon: h.iconUrl ?? g.imageIcon, subtitle: g.consoleName, href: gameHref('psn', g.id, subject) }] : []
    }).slice(0, TOP)
  }, [platform, hours, steamGames, raGames, psnGames, subject])

  const since = formatDay(HOURS_KEPT_FROM, lang)
  const kicker = <Kicker>{T.cards.mostHours}</Kicker>

  if (platform === 'xbox') {
    return (
      <div className="flex flex-col gap-2">
        {kicker}
        <EmptyState icon={<IconClockHour4 className="w-6 h-6" />} title={T.cards.noHoursXboxTitle} subtitle={T.cards.noHoursXboxSub} size="compact" className="py-2" />
      </div>
    )
  }
  if (isLoading) return <SkeletonGameList count={7} />
  if (error) {
    return (
      <SectionFallback error onRefresh={refetch}>
        <SkeletonGameList count={7} />
      </SectionFallback>
    )
  }
  if (rows.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        {kicker}
        <EmptyState
          icon={<IconClockHour4 className="w-6 h-6" />}
          title={T.cards.noHoursTitle}
          subtitle={(platform === 'ra' ? T.cards.noHoursRaSub : T.cards.noHoursSub).replace('{date}', since)}
          size="compact"
          className="py-2"
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 flex-1">
      {kicker}
      <div className="flex flex-col gap-2 enter-rows">
        {rows.map(({ key, title, icon, subtitle, href, minutes }) => (
          <GameListRow
            key={key}
            href={href}
            imageUrl={icon}
            title={title}
            subtitle={subtitle}
            stat={formatPlaytime(minutes, T.steam, lang)}
            statClassName="text-accent"
            share={(minutes / rows[0].minutes) * 100}
          />
        ))}
      </div>
      {rows.length < FEW && <p className="mt-auto text-[0.6875rem] text-text-secondary">{T.cards.hoursFew.replace('{date}', since)}</p>}
    </div>
  )
}
