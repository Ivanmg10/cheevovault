'use client'

import { useMemo, type ReactNode } from 'react'
import { IconClockHour4 } from '@tabler/icons-react'
import type { RecentAchievement } from '@/types/types'
import { useLanguage } from '@/context/LanguageContext'
import { playHabits } from '@/utils/activityInsights'
import { decimal, plural } from '@/utils/utils'
import { upperFirst } from '@/utils/dates'
import EmptyState from '@/components/empty-state/EmptyState'
import CollectionTip from '@/components/collection-page/collection-tip/CollectionTip'
import ChartTip, { ChartHits } from '@/components/ui/ChartTip'
import { Skeleton } from '@/components/ui/Skeleton'
import Kicker from '@/components/ui/Kicker'

const HOUR_MARKS = [0, 6, 12, 18]
/** A Monday, to name the weekdays in the app's language. */
const MONDAY = new Date(2026, 9, 12)
const hour = (h: number) => `${String(h % 24).padStart(2, '0')}:00`

/** One bar of the habits charts, a hit that says its numbers: its height against the tallest, the peak in full accent. */
function Bar({ count, max, peak, label, tip, index }: { count: number; max: number; peak: boolean; label: string; tip: ReactNode; index: number }) {
  return (
    <ChartTip label={label} tip={tip} index={index} side className="flex-1 h-full flex items-end min-w-0">
      <span
        className={`w-full rounded-t-cell ${peak ? 'bg-accent' : 'bg-accent/30'}`}
        style={{ height: count > 0 ? `max(3px, ${(count / max) * 100}%)` : '0' }}
      />
    </ChartTip>
  )
}

/**
 * When the person plays: unlocks of the last year by weekday and by hour of
 * the day, in local time, as two bar charts with the busiest day and three
 * hours in full colour. The sentence on top says the same in words, so the
 * answer does not rest on reading the bars. Each bar, looked at, says more: its
 * share, the days it covers and its own busiest hour or day.
 */
export default function MainPageHabits({ achievements, isLoading }: { achievements: RecentAchievement[]; isLoading?: boolean }) {
  const { T, lang } = useLanguage()
  const habits = useMemo(() => playHabits(achievements), [achievements])
  const days = useMemo(() => {
    const short = new Intl.DateTimeFormat(lang, { weekday: 'short' })
    const long = new Intl.DateTimeFormat(lang, { weekday: 'long' })
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(MONDAY.getFullYear(), MONDAY.getMonth(), MONDAY.getDate() + i)
      return { short: short.format(d), long: long.format(d) }
    })
  }, [lang])

  const header = (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <Kicker>{T.cards.habits}</Kicker>
      <p className="text-[10px] text-text-secondary">{T.cards.habitsHint}</p>
    </div>
  )

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {header}
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton className="h-4 w-3/5" />
          <div className="grid sm:grid-cols-2 gap-6">
            {[7, 24].map((bars) => (
              <div key={bars} className="flex items-end gap-1 h-28">
                {Array.from({ length: bars }, (_, i) => (
                  <Skeleton key={i} radius="tag" className="flex-1" style={{ height: `${30 + ((i * 37) % 70)}%` }} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!habits.peak) {
    return (
      <div className="flex flex-col gap-2">
        {header}
        <EmptyState icon={<IconClockHour4 className="w-6 h-6" />} title={T.cards.noData} size="compact" className="py-2" />
      </div>
    )
  }

  const { day, fromHour } = habits.peak
  const dayMax = Math.max(...habits.byDay)
  const hourMax = Math.max(...habits.byHour)
  const inPeak = (h: number) => (h - fromHour + 24) % 24 < 3
  const count = (n: number) => plural(n, T.plurals.achievements, lang)
  const share = (n: number) => T.cards.habitsTipShare.replace('{n}', Math.round((n / habits.total) * 100).toLocaleString(lang))
  const top = (list: number[]) => list.indexOf(Math.max(...list))
  const dayTip = (d: number) => {
    const n = habits.byDay[d]
    const active = habits.activeDays[d]
    return (
      <CollectionTip title={upperFirst(days[d].long, lang)} lead={count(n)}>
        {n > 0 && (
          <span className="flex flex-col text-text-secondary">
            <span>{share(n)}</span>
            <span>{T.cards.habitsTipDays.replace('{n}', active.toLocaleString(lang))}</span>
            <span>{T.cards.habitsTipAverage.replace('{n}', decimal(n / Math.max(active, 1), lang))}</span>
            <span>{T.cards.habitsTipPeakHour.replace('{hour}', hour(top(habits.byDayHour[d])))}</span>
          </span>
        )}
      </CollectionTip>
    )
  }
  const hourTip = (h: number) => {
    const n = habits.byHour[h]
    return (
      <CollectionTip title={`${hour(h)}–${hour(h + 1)}`} lead={count(n)}>
        {n > 0 && (
          <span className="flex flex-col text-text-secondary">
            <span>{share(n)}</span>
            <span>{T.cards.habitsTipPeakDay.replace('{day}', days[top(habits.byDayHour.map((row) => row[h]))].long)}</span>
          </span>
        )}
      </CollectionTip>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {header}
      <p className="text-sm font-semibold">
        {T.cards.habitsPeak.replace('{day}', days[day].long).replace('{from}', hour(fromHour)).replace('{to}', hour(fromHour + 3))}
      </p>

      {/* The sentence above says what matters; the bars are its picture, and each says its numbers when looked at. */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-5">
        <div className="flex flex-col gap-1.5">
          <ChartHits label={T.cards.habits} className="flex items-end gap-1 h-28">
            {habits.byDay.map((n, d) => (
              <Bar key={d} index={d} count={n} max={dayMax} peak={d === day} label={`${days[d].long}: ${count(n)}`} tip={dayTip(d)} />
            ))}
          </ChartHits>
          <div aria-hidden="true" className="flex gap-1">
            {days.map((d, i) => (
              <span key={i} className={`flex-1 text-center text-[10px] capitalize whitespace-nowrap ${i === day ? 'text-text-main font-semibold' : 'text-text-secondary'}`}>
                {d.short}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <ChartHits label={T.cards.habitsHint} className="flex items-end gap-[3px] h-28">
            {habits.byHour.map((n, h) => (
              <Bar key={h} index={h} count={n} max={hourMax} peak={inPeak(h)} label={`${hour(h)}: ${count(n)}`} tip={hourTip(h)} />
            ))}
          </ChartHits>
          <div aria-hidden="true" className="flex gap-[3px]">
            {habits.byHour.map((_, h) => (
              <span key={h} className="flex-1 text-[10px] text-text-secondary leading-none min-w-0">
                {HOUR_MARKS.includes(h) ? hour(h) : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
