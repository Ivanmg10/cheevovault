'use client'

import { useMemo, useState } from 'react'
import { IconArrowDownRight, IconArrowUpRight, IconMinus } from '@tabler/icons-react'
import type { RecentAchievement } from '@/types/types'
import { useLanguage } from '@/context/LanguageContext'
import { compareMonths, monthPace, type MonthNumbers } from '@/utils/activityInsights'
import { formatMonth, localDay } from '@/utils/dates'
import { plural } from '@/utils/utils'
import { Skeleton } from '@/components/ui/Skeleton'
import PaceChart from '@/components/ui/PaceChart'
import Kicker from '@/components/ui/Kicker'

/**
 * This month against the last: the pace, added up day by day against the whole of last month (a line each, with
 * where today stands), and beside it achievements, games played and active days against the same days of last
 * month, each with how far it moved. The arrow and the sign say up or down, the colour only repeats it.
 */
export default function MainPageMonthCompare({ achievements, isLoading }: { achievements: RecentAchievement[]; isLoading?: boolean }) {
  const { T, lang } = useLanguage()
  // Read once: render has to give the same answer every time.
  const [now] = useState(() => new Date())
  const c = useMemo(() => compareMonths(achievements, now), [achievements, now])
  const pace = useMemo(() => monthPace(achievements, now), [achievements, now])
  const range = useMemo(() => {
    const from = c.previousMonth
    const to = new Date(from.getFullYear(), from.getMonth(), c.throughDay)
    return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).formatRange(from, to)
  }, [c, lang])

  const n = (v: number) => v.toLocaleString(lang)
  const thisMonth = formatMonth(localDay(now), lang, 'name')
  const lastMonth = formatMonth(localDay(c.previousMonth), lang, 'name')
  const soFar = pace.current.at(-1) ?? 0
  const whole = pace.previous.at(-1) ?? 0
  const tiles: { key: keyof MonthNumbers; label: string }[] = [
    { key: 'unlocks', label: T.cards.monthUnlocks },
    { key: 'games', label: T.cards.monthGames },
    { key: 'days', label: T.cards.monthDays },
  ]

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Kicker>{T.cards.monthCompare}</Kicker>
        <p className="text-[10px] text-text-secondary">{T.cards.monthPaceHint}</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6">
        <div className="flex flex-col gap-2.5 min-w-0">
          <p className="text-sm font-bold text-text-main">
            {isLoading ? (
              <Skeleton className="h-[1lh] w-72 max-w-full" />
            ) : (
              T.cards.monthPaceLine.replace('{n}', plural(soFar, T.plurals.achievements, lang)).replace('{month}', lastMonth).replace('{m}', n(whole))
            )}
          </p>
          {isLoading ? (
            <Skeleton radius="tile" className="h-[150px]" />
          ) : (
            <PaceChart
              current={pace.current}
              whole={pace.previous}
              length={pace.daysInMonth}
              todayLabel={T.cards.monthPaceToday.replace('{day}', String(now.getDate())).replace('{n}', n(soFar))}
              endLabel={T.cards.monthPaceEnd.replace('{month}', lastMonth).replace('{n}', n(whole))}
              axis={[1, 10, 20, Math.max(pace.daysInMonth, pace.previous.length)].map(String)}
              legend={[thisMonth, T.cards.monthPaceWhole.replace('{month}', lastMonth)]}
            />
          )}
        </div>
        <dl className="flex flex-col justify-center gap-3.5">
          {tiles.map(({ key, label }) => {
            const value = c.current[key]
            const delta = value - c.previous[key]
            const Arrow = delta > 0 ? IconArrowUpRight : delta < 0 ? IconArrowDownRight : IconMinus
            const tone = delta > 0 ? 'text-success' : delta < 0 ? 'text-danger' : 'text-text-secondary'
            return (
              <div key={key} className="flex items-baseline justify-between gap-3 pb-3 shadow-hairline-b-soft">
                <dt className="text-[13px] text-text-secondary">{label}</dt>
                <dd className="flex items-baseline gap-2.5">
                  <span className="font-display italic font-extrabold text-[34px] leading-none tabular-nums">
                    {isLoading ? <Skeleton className="h-[1lh] w-12" /> : n(value)}
                  </span>
                  <span className={`flex min-w-[4.5rem] items-center text-xs font-bold tabular-nums ${tone}`}>
                    {!isLoading && (
                      <>
                        <Arrow size={14} aria-hidden="true" />
                        {delta > 0 ? `+${n(delta)}` : delta < 0 ? n(delta) : T.cards.monthSame}
                      </>
                    )}
                  </span>
                </dd>
              </div>
            )
          })}
          <p className="text-[10px] text-text-secondary">{T.cards.monthVs.replace('{range}', range)}</p>
        </dl>
      </div>
    </div>
  )
}
