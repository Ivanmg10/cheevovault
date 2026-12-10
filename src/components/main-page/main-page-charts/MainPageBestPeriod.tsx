'use client'

import { useState } from 'react'
import { RecentAchievement } from '@/types/types'
import MainPageBestPeriodRow from './main-page-best-period-row/MainPageBestPeriodRow'
import MainPageBestPeriodAchievements from './main-page-best-period-achievements/MainPageBestPeriodAchievements'
import PsnUnverifiedLine from '@/components/psn-unverified-line/PsnUnverifiedLine'
import CollectionTip from '@/components/collection-page/collection-tip/CollectionTip'
import { useLanguage } from '@/context/LanguageContext'
import { useMainPlatform } from '@/context/MainPlatformContext'
import { useBestPeriods } from '@/hooks/useBestPeriods'
import { usePsnUnverified } from '@/hooks/usePsnUnverified'
import { usePeriodPicker } from '@/hooks/usePeriodPicker'
import { Skeleton } from '@/components/ui/Skeleton'
import ErrorRetry from '@/components/ui/ErrorRetry'
import Kicker from '@/components/ui/Kicker'
import { formatDay, formatMonth } from '@/utils/dates'
import { recentStarts, type PeriodKind } from '@/utils/periodRange'
import type { BestPeriod } from '@/lib/bestPeriods'

const KINDS: PeriodKind[] = ['day', 'week', 'month']

/**
 * Best performance: the best day, week and month of every platform added up, in Vault Points over the whole history
 * (the rankings' own numbers: UTC days, Monday-UTC weeks), each on one line with the last 30 days, 16 weeks or 12
 * months drawn against it. A click on a record lists its achievements, from every linked platform; each bar, looked
 * at, says its period and its points, and opens it. A PlayStation not yet verified adds nothing, and a line says so.
 */
export default function MainPageBestPeriod({ xboxYear }: { xboxYear: RecentAchievement[] }) {
  const { T, lang } = useLanguage()
  const { linked } = useMainPlatform()
  const { periods: best, isLoading, error, refetch } = useBestPeriods()
  const unverified = usePsnUnverified()
  const { pick, close, busy, opened } = usePeriodPicker(linked, xboxYear)
  // Read once: render has to give the same answer every time.
  const [now] = useState(() => Date.now())

  const label = { day: T.cards.bestDay, week: T.cards.bestWeek, month: T.cards.bestMonth }
  /** The line under the period: when it was. */
  const when = (kind: PeriodKind, start: string) =>
    kind === 'day' ? formatDay(start, lang) : kind === 'week' ? T.cards.weekOf.replace('{date}', formatDay(start, lang)) : formatMonth(start, lang)

  const points = (v: number) => `${v.toLocaleString(lang)} ${T.cards.vaultPointsUnit}`
  /** What each bar of a record's row says, and the period it opens. */
  const hit = (kind: PeriodKind, record: number) => {
    const starts = recentStarts(kind, now)
    return (i: number) => {
      const v = best?.recent[kind][i] ?? 0
      const start = starts[i]
      const notes = [v > 0 && v >= record && T.cards.recordTag, i === starts.length - 1 && T.cards.periodNow].filter(Boolean).join(' / ')
      return {
        label: `${when(kind, start)}: ${points(v)}`,
        tip: (
          <CollectionTip title={when(kind, start)} lead={points(v)}>
            {notes && <span className="font-semibold text-accent">{notes}</span>}
            {v > 0 && <span className="text-text-secondary">{T.cards.periodOpen}</span>}
          </CollectionTip>
        ),
        onClick: v > 0 ? () => pick({ kind, start }) : undefined,
      }
    }
  }

  const row = (kind: PeriodKind, period: BestPeriod | null | undefined) =>
    period ? (
      <MainPageBestPeriodRow
        key={kind}
        label={label[kind]}
        value={period.points.toLocaleString(lang)}
        record={period.points}
        recent={best?.recent[kind] ?? []}
        when={when(kind, period.start)}
        aria={`${label[kind]}: ${points(period.points)}, ${when(kind, period.start)}`}
        hit={hit(kind, period.points)}
        busy={busy?.kind === kind}
        onClick={() => pick({ kind, start: period.start })}
      />
    ) : (
      <div key={kind} className="bg-bg-main rounded-box px-3 py-2.5 text-xs text-text-secondary">{T.cards.noData}</div>
    )

  return (
    <div className="flex flex-col gap-3 flex-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Kicker>{T.cards.bestPerformance}</Kicker>
        <p className="text-[10px] text-text-secondary">{T.cards.bestPerformanceHint}</p>
      </div>

      {isLoading ? (
        <div aria-busy="true" className="flex flex-col gap-2">
          {KINDS.map((kind) => (
            <div key={kind} className="bg-bg-main rounded-box px-2.5 py-2 flex items-center gap-2.5">
              <Skeleton className="w-[5.75rem] h-7" />
              <Skeleton className="flex-1 h-[30px]" />
              <Skeleton className="w-12 h-6" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorRetry message={T.charts.failedToLoad} retryLabel={T.gameInfoPage.retry} onRetry={refetch} />
      ) : (
        <div className="flex flex-col gap-2 enter-rows">{KINDS.map((kind) => row(kind, best?.[kind]))}</div>
      )}
      {unverified && <PsnUnverifiedLine className="mt-auto" />}

      <MainPageBestPeriodAchievements opened={opened} onClose={close} />
    </div>
  )
}
