'use client'

import { useLanguage } from '@/context/LanguageContext'
import { GAME_SOURCES, PLATFORM_NAME } from '@/utils/gameRef'
import type { YearSplit } from '@/utils/collectionCharts'
import { plural } from '@/utils/utils'
import ChartTip, { ChartHits } from '@/components/ui/ChartTip'
import DataBar from '@/components/ui/DataBar'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionChartLegend, { SWATCH } from '../collection-chart-legend/CollectionChartLegend'
import CollectionTip from '../collection-tip/CollectionTip'

/**
 * "Every year, from where": a column per year, its games stacked by platform in the platforms' colours (upright, as data:
 * each part is a `DataBar`). The figure is the platform the most games came from.
 */
export default function CollectionYearSplit({ years }: { years: YearSplit[] }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.charts.years
  const max = Math.max(1, ...years.map((y) => y.total))
  const used = GAME_SOURCES.filter((s) => years.some((y) => y.bySource[s]))
  const all = years.reduce((sum, y) => sum + y.total, 0)
  const byPlatform = used.map((s) => ({ source: s, n: years.reduce((sum, y) => sum + (y.bySource[s] ?? 0), 0) })).sort((a, b) => b.n - a.n)
  const named = (y: YearSplit) => `${y.year}: ${used.filter((s) => y.bySource[s]).map((s) => `${PLATFORM_NAME[s]} ${y.bySource[s]}`).join(', ') || 0}`
  const list = years.map(named).join('; ')

  return (
    <CollectionChart
      title={t.title}
      figure={byPlatform[0] ? PLATFORM_NAME[byPlatform[0].source] : T.collectionPage.pace.noneYet}
      sub={byPlatform[0] ? t.sub.replace('{n}', byPlatform[0].n.toLocaleString(lang)).replace('{total}', all.toLocaleString(lang)) : undefined}
      line={t.line}
      note={t.note}
      empty={all ? undefined : T.collectionPage.calendar.none}
    >
      <CollectionChartLegend sources={used} />
      <div className="flex-1 min-h-32 flex flex-col gap-1.5">
        <ChartHits label={t.aria.replace('{list}', list)} className="flex-1 flex items-end gap-1.5 shadow-hairline-b">
          {years.map((y, i) => (
            <ChartTip
              key={y.year}
              label={named(y)}
              index={i}
              className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1"
              tip={
                <CollectionTip title={String(y.year)} lead={plural(y.total, T.plurals.games, lang)}>
                  <ul className="flex flex-col gap-1">
                    {used.filter((s) => y.bySource[s]).map((s) => (
                      <li key={s} className="flex items-center gap-1.5 text-text-main">
                        <span aria-hidden="true" className={`size-2 rounded-full ${SWATCH[s]}`} />
                        <span className="flex-1">{PLATFORM_NAME[s]}</span>
                        <span className="font-bold tabular-nums">{y.bySource[s]}</span>
                      </li>
                    ))}
                  </ul>
                </CollectionTip>
              }
            >
              <span className="text-[0.6875rem] font-bold tabular-nums text-text-main">{y.total || ''}</span>
              <div className="w-full max-w-11 flex flex-col-reverse gap-px" style={{ height: `max(${y.total ? 4 : 2}px, ${(y.total / max) * 100}%)` }}>
                {y.total === 0 && <DataBar axis="y" share={1} tone="muted" className="w-full" />}
                {used.filter((s) => y.bySource[s]).map((s) => (
                  <DataBar key={s} axis="y" share={y.bySource[s]! / y.total} tone={s} grow className="w-full" />
                ))}
              </div>
            </ChartTip>
          ))}
        </ChartHits>
        <div aria-hidden="true" className="flex gap-1.5">
          {years.map((y) => (
            <span key={y.year} className="flex-1 min-w-0 text-center text-[0.6875rem] text-text-secondary whitespace-nowrap">{`'${String(y.year).slice(2)}`}</span>
          ))}
        </div>
      </div>
    </CollectionChart>
  )
}
