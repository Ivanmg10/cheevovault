'use client'

import { useLanguage } from '@/context/LanguageContext'
import { GAME_SOURCES, PLATFORM_NAME } from '@/utils/gameRef'
import type { YearSplit } from '@/utils/collectionCharts'
import DataBar from '@/components/ui/DataBar'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionChartLegend from '../collection-chart-legend/CollectionChartLegend'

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
  const list = years.map((y) => `${y.year}: ${used.filter((s) => y.bySource[s]).map((s) => `${PLATFORM_NAME[s]} ${y.bySource[s]}`).join(', ') || 0}`).join('; ')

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
        <div role="img" aria-label={t.aria.replace('{list}', list)} className="flex-1 flex items-end gap-1.5 shadow-hairline-b">
          {years.map((y) => (
            <div key={y.year} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1">
              <span className="text-[0.6875rem] font-bold tabular-nums text-text-main">{y.total || ''}</span>
              <div className="w-full max-w-11 flex flex-col-reverse gap-px" style={{ height: `max(${y.total ? 4 : 2}px, ${(y.total / max) * 100}%)` }}>
                {y.total === 0 && <DataBar axis="y" share={1} tone="muted" className="w-full" />}
                {used.filter((s) => y.bySource[s]).map((s) => (
                  <DataBar key={s} axis="y" share={y.bySource[s]! / y.total} tone={s} grow className="w-full" />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="flex gap-1.5">
          {years.map((y) => (
            <span key={y.year} className="flex-1 min-w-0 text-center text-[0.6875rem] text-text-secondary whitespace-nowrap">{`'${String(y.year).slice(2)}`}</span>
          ))}
        </div>
      </div>
    </CollectionChart>
  )
}
