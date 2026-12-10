'use client'

import { RecentAchievement } from '@/types/types'
import type { GameSource } from '@/types/game'
import MainPageBestPeriodRow from './main-page-best-period-row/MainPageBestPeriodRow'
import MainPageBestPeriodAchievements from './main-page-best-period-achievements/MainPageBestPeriodAchievements'
import PsnUnverifiedLine from '@/components/psn-unverified-line/PsnUnverifiedLine'
import { useLanguage } from '@/context/LanguageContext'
import { useBestPeriods } from '@/hooks/useBestPeriods'
import { usePsnUnverified } from '@/hooks/usePsnUnverified'
import { usePeriodPicker } from '@/hooks/usePeriodPicker'
import { Skeleton } from '@/components/ui/Skeleton'
import ErrorRetry from '@/components/ui/ErrorRetry'
import Kicker from '@/components/ui/Kicker'
import { formatDay, formatMonth } from '@/utils/dates'
import { startedWithinYear, type PeriodKind } from '@/utils/periodRange'
import type { BestPeriod } from '@/lib/bestPeriods'

const KINDS: PeriodKind[] = ['day', 'week', 'month']

/**
 * Best performance: the best day, week and month of the platform picked at the top of the page, in Vault Points over
 * the whole history (the rankings' own numbers: UTC days, Monday-UTC weeks), each on one line with the last 30 days,
 * 16 weeks or 12 months drawn against it. A click on one lists its achievements.
 * A PlayStation not yet verified scores nothing, so the card asks for the verification instead.
 */
export default function MainPageBestPeriod({ platform, xboxYear }: { platform: GameSource; xboxYear: RecentAchievement[] }) {
  const { T, lang } = useLanguage()
  const { periods, isLoading, error, refetch } = useBestPeriods()
  const unverified = usePsnUnverified()
  const { pick, close, busy, opened } = usePeriodPicker(platform, xboxYear)
  const best = periods?.[platform]

  const label = { day: T.cards.bestDay, week: T.cards.bestWeek, month: T.cards.bestMonth }
  /** The line under the period: when it was. */
  const when = (kind: PeriodKind, start: string) =>
    kind === 'day' ? formatDay(start, lang) : kind === 'week' ? T.cards.weekOf.replace('{date}', formatDay(start, lang)) : formatMonth(start, lang)

  const row = (kind: PeriodKind, period: BestPeriod | null | undefined) =>
    period ? (
      <MainPageBestPeriodRow
        key={kind}
        label={label[kind]}
        value={period.points.toLocaleString(lang)}
        record={period.points}
        recent={best?.recent?.[kind] ?? []}
        when={when(kind, period.start)}
        aria={`${label[kind]}: ${period.points.toLocaleString(lang)} ${T.cards.vaultPointsUnit}, ${when(kind, period.start)}`}
        busy={busy === kind}
        // Xbox's list is its year, kept in the browser: an older period has nothing to open.
        onClick={platform === 'xbox' && !startedWithinYear(period.start) ? undefined : () => pick({ kind, start: period.start })}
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

      {platform === 'psn' && unverified ? (
        <div className="flex-1 flex items-center justify-center">
          <PsnUnverifiedLine action />
        </div>
      ) : isLoading ? (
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

      <MainPageBestPeriodAchievements opened={opened} onClose={close} />
    </div>
  )
}
