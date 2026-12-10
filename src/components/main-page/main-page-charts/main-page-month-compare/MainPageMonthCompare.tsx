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
import ChartTip, { ChartHits } from '@/components/ui/ChartTip'
import CollectionTip from '@/components/collection-page/collection-tip/CollectionTip'
import Kicker from '@/components/ui/Kicker'

/**
 * This month against the last: the pace, added up day by day against the whole of last month (a line each, with
 * where today stands), and beside it achievements, games played and active days against the same days of last
 * month, each with how far it moved. The arrow and the sign say up or down, the colour only repeats it. Every day of
 * the line and every figure says more when looked at: both months on that day, and both ranges with the change.
 */
export default function MainPageMonthCompare({ achievements, isLoading }: { achievements: RecentAchievement[]; isLoading?: boolean }) {
  const { T, lang } = useLanguage()
  // Read once: render has to give the same answer every time.
  const [now] = useState(() => new Date())
  const c = useMemo(() => compareMonths(achievements, now), [achievements, now])
  const pace = useMemo(() => monthPace(achievements, now), [achievements, now])
  const [range, rangeNow] = useMemo(() => {
    const span = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' })
    const from = c.previousMonth
    const first = new Date(now.getFullYear(), now.getMonth(), 1)
    return [span.formatRange(from, new Date(from.getFullYear(), from.getMonth(), c.throughDay)), span.formatRange(first, new Date(first.getFullYear(), first.getMonth(), c.throughDay))]
  }, [c, lang, now])

  const n = (v: number) => v.toLocaleString(lang)
  const thisMonth = formatMonth(localDay(now), lang, 'name')
  const lastMonth = formatMonth(localDay(c.previousMonth), lang, 'name')
  const soFar = pace.current.at(-1) ?? 0
  const whole = pace.previous.at(-1) ?? 0
  const ofDay = (list: number[], i: number) => list[i] - (i > 0 ? list[i - 1] : 0)
  const dayLine = (month: string, list: number[], i: number) =>
    `${T.cards.monthPaceEnd.replace('{month}', month).replace('{n}', n(list[i]))} (${T.cards.monthTipThatDay.replace('{n}', n(ofDay(list, i)))})`
  const day = (i: number) => {
    const title = T.cards.monthTipDay.replace('{day}', String(i + 1))
    const mine = i < pace.current.length
    const theirs = i < pace.previous.length
    const gap = mine && theirs ? pace.current[i] - pace.previous[i] : null
    const versus =
      gap === null ? null : (gap > 0 ? T.cards.monthTipAhead : gap < 0 ? T.cards.monthTipBehind : T.cards.monthTipEven).replace('{n}', n(Math.abs(gap))).replace('{month}', lastMonth)
    const lines = [mine && dayLine(thisMonth, pace.current, i), theirs && dayLine(lastMonth, pace.previous, i)].filter(Boolean) as string[]
    return {
      label: `${title}: ${lines.join(', ')}`,
      tip: (
        <CollectionTip title={title}>
          <span className="flex flex-col text-text-secondary">
            {lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
            {versus && <span className="font-semibold text-text-main">{versus}</span>}
          </span>
        </CollectionTip>
      ),
    }
  }
  const change = (now: number, before: number) =>
    before > 0 ? T.cards.monthTipChange.replace('{pct}', `${now >= before ? '+' : ''}${Math.round(((now - before) / before) * 100).toLocaleString(lang)} %`) : null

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
              label={T.cards.monthCompare}
              day={day}
            />
          )}
        </div>
        <div className="flex flex-col justify-center gap-3.5">
          <ChartHits label={T.cards.monthCompare} className="flex flex-col gap-3.5">
            {tiles.map(({ key, label }, i) => {
              const value = c.current[key]
              const before = c.previous[key]
              const delta = value - before
              const Arrow = delta > 0 ? IconArrowUpRight : delta < 0 ? IconArrowDownRight : IconMinus
              const tone = delta > 0 ? 'text-success' : delta < 0 ? 'text-danger' : 'text-text-secondary'
              const lines = [`${rangeNow}: ${n(value)}`, `${range}: ${n(before)}`, change(value, before)].filter(Boolean) as string[]
              return (
                <ChartTip
                  key={key}
                  index={i}
                  label={`${label}: ${lines.join(', ')}`}
                  tip={
                    <CollectionTip title={label}>
                      <span className="flex flex-col text-text-secondary">
                        {lines.map((line) => (
                          <span key={line}>{line}</span>
                        ))}
                      </span>
                    </CollectionTip>
                  }
                  className="flex items-baseline justify-between gap-3 pb-3 shadow-hairline-b-soft cursor-default"
                >
                  <span className="text-[13px] text-text-secondary">{label}</span>
                  <span className="flex items-baseline gap-2.5">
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
                  </span>
                </ChartTip>
              )
            })}
          </ChartHits>
          <p className="text-[10px] text-text-secondary">{T.cards.monthVs.replace('{range}', range)}</p>
        </div>
      </div>
    </div>
  )
}
