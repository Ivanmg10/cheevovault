'use client'

import { useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useLanguage } from '@/context/LanguageContext'
import { formatDay, formatMonth } from '@/utils/dates'
import { plural } from '@/utils/utils'
import { milestones, nextMark, type DatedGame, type GrowthPoint } from '@/utils/collectionStats'
import { LineChartSkeleton } from '@/components/ui/ChartSkeleton'
import Facts from '@/components/ui/Facts'
import Kicker from '@/components/ui/Kicker'
import SectionHead from '@/components/ui/SectionHead'
import CollectionGrowthTooltip from './collection-growth-tooltip/CollectionGrowthTooltip'

// recharts is the heaviest thing on the page: it arrives after the page is up, in the room the chart keeps.
const AchievementsLinePlot = dynamic(() => import('@/components/achivements-line-chart/achievements-line-plot/AchievementsLinePlot'), {
  loading: () => <LineChartSkeleton />,
})

/** Up to this many months every one is labelled; past it, only each January (by its year). */
const LABEL_ALL = 14

/**
 * "How your collection has grown": the running total of games at 100 % by month, a dot on each month that added one,
 * a ring on the milestones (the 10th, the 25th, every 50th) and, under it, the milestones in words and the next mark.
 * Hovering, tapping or the arrow keys show a month (`CollectionGrowthTooltip`); a screen reader gets the months that
 * added games as a list instead. It is the home's line (`AchievementsLinePlot`, lazy) with a month per point.
 */
export default function CollectionGrowth({ points, dated }: { points: GrowthPoint[]; dated: DatedGame[] }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.growth
  const marks = useMemo(() => milestones(dated), [dated])
  const labelAll = points.length <= LABEL_ALL
  const ticks = useMemo(() => points.map((p) => p.month).filter((m) => labelAll || m.endsWith('-01')), [points, labelAll])
  const ringed = useMemo(
    () => marks.flatMap((m) => {
      const month = points.find((p) => p.month === m.game.day.slice(0, 7))
      return month ? [{ x: month.month, y: month.total }] : []
    }),
    [marks, points],
  )
  const next = nextMark(dated.length)
  const gained = points.filter((p) => p.added > 0)

  return (
    <div className="flex flex-col gap-3">
      <SectionHead title={t.title} aside={t.nextMark.replace('{mark}', String(next.mark)).replace('{missing}', String(next.missing))} size="lg" />

      <div role="group" aria-label={dated.length ? t.aria.replace('{count}', plural(dated.length, T.plurals.games, lang)).replace('{month}', formatMonth(points[0].month, lang).toLocaleLowerCase(lang)) : t.empty} className="relative h-56 shadow-hairline-b">
        {points.length === 0 ? (
          <p className="absolute inset-0 flex items-center justify-center text-center px-4 text-[0.8125rem] text-text-secondary">{t.empty}</p>
        ) : (
          <AchievementsLinePlot
            data={points}
            x="month"
            y="total"
            dotWhen="added"
            ticks={ticks}
            marks={ringed}
            tick={(month) => (labelAll ? formatMonth(month, lang, 'short') : month.slice(0, 4))}
            tooltip={<CollectionGrowthTooltip />}
          />
        )}
      </div>

      {gained.length > 0 && (
        <>
          <ul className="sr-only">
            {gained.map((p) => (
              <li key={p.month}>{`${formatMonth(p.month, lang)}: ${plural(p.added, T.plurals.games, lang)}, ${p.total} ${t.inTotal}. ${p.games.map((g) => g.game.title).join(', ')}`}</li>
            ))}
          </ul>
          <p className="text-xs text-text-secondary">{t.hint}</p>
        </>
      )}

      {marks.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <Kicker>{t.marks}</Kicker>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-text-secondary">
            {marks.map(({ n, game }) => (
              <li key={n}>
                <Facts items={[<span key="n" className="font-bold text-text-main">{t.mark.replace('{n}', String(n))}</span>, game.game.title, formatDay(game.day, lang)]} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
