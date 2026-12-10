'use client'

import { useMemo, useState } from 'react'
import { IconActivity } from '@tabler/icons-react'
import type { RecentAchievement } from '@/types/types'
import type { GameSource } from '@/types/game'
import { useLanguage } from '@/context/LanguageContext'
import { useSubject } from '@/context/SubjectContext'
import { useMainPlatform } from '@/context/MainPlatformContext'
import { useGameHours } from '@/hooks/useGameHours'
import { achievementGameIconUrl, decimal, plural } from '@/utils/utils'
import { formatPlaytime } from '@/utils/steamFeed'
import { gameHref } from '@/utils/gameRef'
import { formatDay, localDay, unlockDay } from '@/utils/dates'
import GameIcon from '@/components/game-icon/GameIcon'
import CoverScatter from '@/components/ui/CoverScatter'
import Facts from '@/components/ui/Facts'
import Kicker from '@/components/ui/Kicker'
import SegmentedControl from '@/components/ui/SegmentedControl'
import { Skeleton } from '@/components/ui/Skeleton'
import { SectionFallback } from '@/components/ui/SectionFallback'
import EmptyState from '@/components/empty-state/EmptyState'

/** The first day with hours per day kept (migration 050): before it the hours can only be fewer than they will be. */
const HOURS_KEPT_FROM = '2026-11-21'
/** The most games on the plane: past a dozen the covers hide each other. */
const MOST = 12
/** Below this many games with hours the card says why there are few. */
const FEW = 5

/** The platforms that keep hours per day (Xbox does not), by their short names: brands, the same in every language. */
const WITH_HOURS = [
  { value: 'ra', label: 'RA' },
  { value: 'steam', label: 'Steam' },
  { value: 'psn', label: 'PSN' },
] as const
type Shown = 'all' | (typeof WITH_HOURS)[number]['value']

type Game = { href: string; source: GameSource; id: number; title: string; icon?: string; subtitle?: string; count: number; minutes: number }

/**
 * Most achievements and most hours, last 30 days, of every platform that keeps hours (Xbox does not): every game a
 * cover on a plane, its achievements up and its hours across, so what pays off (many achievements in few hours) and
 * what absorbs (many hours, few achievements) read at a glance. A quiet switch of its own narrows it to one platform.
 * A cover opens its game; looked at, it says its numbers. The hours are the viewer's own (/api/me): a visitor gets
 * the list of most achievements instead (the parent picks).
 */
export default function MainPageGamesScatter({ achievements, isLoading: achLoading }: { achievements: RecentAchievement[]; isLoading?: boolean }) {
  const { T, lang } = useLanguage()
  const subject = useSubject()
  const { linked } = useMainPlatform()
  const [shown, setShown] = useState<Shown>('all')
  const { rows: allHours, isLoading: hoursLoading, error, refetch } = useGameHours()
  const options = WITH_HOURS.filter((o) => linked.includes(o.value))
  const wanted = (source: GameSource) => source !== 'xbox' && (shown === 'all' || source === shown)
  const hours = useMemo(() => allHours.filter((h) => wanted(h.source)), [allHours, shown]) // eslint-disable-line react-hooks/exhaustive-deps

  const games = useMemo<Game[]>(() => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 30)
    const from = localDay(cutoff)
    const byHref = new Map<string, Game>()
    for (const a of achievements) {
      const source = a.Source ?? 'ra'
      if (!wanted(source) || unlockDay(a.Date) < from) continue
      const href = gameHref(source, a.GameID, subject)
      const g = byHref.get(href) ?? { href, source, id: a.GameID, title: a.GameTitle, icon: achievementGameIconUrl(a), subtitle: a.ConsoleName, count: 0, minutes: 0 }
      g.count++
      byHref.set(href, g)
    }
    for (const h of hours) {
      const g = byHref.get(h.href)
      // The hours' own title and picture: a PlayStation title played inside a collection is named as played.
      byHref.set(h.href, { ...h, ...(g ? { count: g.count, icon: h.icon ?? g.icon } : { count: 0 }) })
    }
    const all = [...byHref.values()]
    const topCount = Math.max(1, ...all.map((g) => g.count))
    const topMinutes = Math.max(1, ...all.map((g) => g.minutes))
    // The busiest by either measure, so a game played for hours with no achievement still shows.
    const weight = (g: Game) => Math.max(g.count / topCount, g.minutes / topMinutes)
    return all.sort((a, b) => weight(b) - weight(a)).slice(0, MOST)
  }, [achievements, hours, shown, subject]) // eslint-disable-line react-hooks/exhaustive-deps

  const time = (minutes: number) => (minutes > 0 ? formatPlaytime(minutes, T.steam, lang) : T.cards.scatterNoHours)
  const perHour = (g: Game) => (g.count > 0 && g.minutes > 0 ? g.count / (g.minutes / 60) : 0)
  const best = games.reduce<Game | null>((top, g) => (perHour(g) > (top ? perHour(top) : 0) ? g : top), null)
  const since = formatDay(HOURS_KEPT_FROM, lang)
  const head = (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Kicker>{T.cards.gamesScatter}</Kicker>
        <p className="text-[10px] text-text-secondary">{T.cards.activityLastDays.replace('{n}', '30')}</p>
      </div>
      {options.length > 1 && (
        <SegmentedControl
          aria-label={T.cards.scatterPlatform}
          size="xs"
          tone="outline"
          value={shown}
          onChange={setShown}
          options={[{ value: 'all' as Shown, label: T.cards.scatterAll }, ...options]}
        />
      )}
    </div>
  )

  if (achLoading || hoursLoading || error) {
    return (
      <SectionFallback error={error} onRefresh={refetch}>
        <div aria-busy="true" className="flex flex-col gap-3 flex-1">
          {head}
          <Skeleton className="h-[1lh] w-64 max-w-full" />
          <Skeleton radius="tile" className="min-h-72 flex-1" />
        </div>
      </SectionFallback>
    )
  }

  if (games.length === 0) {
    return (
      <div className="flex flex-col gap-3 flex-1">
        {head}
        <EmptyState icon={<IconActivity className="w-6 h-6" />} title={T.cards.noData} size="compact" className="py-2" />
      </div>
    )
  }

  const facts = (g: Game) => [plural(g.count, T.plurals.achievements, lang), time(g.minutes), perHour(g) > 0 && T.cards.scatterPerHour.replace('{n}', decimal(perHour(g), lang))]

  return (
    <div className="flex flex-col gap-3 flex-1" data-tip-bounds="">
      {head}
      {best && (
        <p className="text-sm font-bold text-text-main">
          {T.cards.scatterBest.replace('{game}', best.title).replace('{n}', plural(best.count, T.plurals.achievements, lang)).replace('{time}', time(best.minutes))}
        </p>
      )}
      <CoverScatter
        key={shown}
        label={T.cards.gamesScatter}
        xLabel={T.cards.scatterAcross}
        yLabel={T.cards.scatterUp}
        xFormat={(minutes) => formatPlaytime(Math.round(minutes), T.steam, lang)}
        zoom={{ from: T.cards.scatterZoomFrom, to: T.cards.scatterZoomTo, reset: T.cards.scatterZoomReset }}
        corners={{ topLeft: [T.cards.scatterPays, T.cards.scatterPaysSub], bottomRight: [T.cards.scatterAbsorbs, T.cards.scatterAbsorbsSub] }}
        points={games.map((g) => ({
          key: g.href,
          x: g.minutes,
          y: g.count,
          href: g.href,
          label: T.cards.scatterPoint.replace('{game}', g.title).replace('{n}', plural(g.count, T.plurals.achievements, lang)).replace('{time}', time(g.minutes)),
          cover: <GameIcon source={g.source} id={g.id} imageUrl={g.icon} size={44} />,
          tip: (
            <div className="flex flex-col gap-2 text-xs">
              <div className="flex items-center gap-2.5">
                <GameIcon source={g.source} id={g.id} imageUrl={g.icon} size={40} className="size-10 shrink-0 rounded-icon" />
                <div className="flex min-w-0 flex-col">
                  <span className="text-[13px] font-bold text-text-main">{g.title}</span>
                  {g.subtitle && <span className="text-text-secondary">{g.subtitle}</span>}
                </div>
              </div>
              <p className="text-text-secondary">
                <Facts items={facts(g)} />
              </p>
            </div>
          ),
        }))}
      />
      <p className="text-[11px] text-text-secondary">
        {T.cards.scatterNote}
        {hours.length < FEW && ` ${T.cards.hoursFew.replace('{date}', since)}`}
      </p>
    </div>
  )
}
