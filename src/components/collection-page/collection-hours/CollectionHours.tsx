'use client'

import { useLanguage } from '@/context/LanguageContext'
import type { hoursOf } from '@/utils/collectionCharts'
import DataBar from '@/components/ui/DataBar'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionChartLegend from '../collection-chart-legend/CollectionChartLegend'

/** Whole hours, at least one: a game of a few minutes is not "0 h". */
const toHours = (minutes: number) => Math.max(1, Math.round(minutes / 60))

/**
 * "The hours of each 100 %": a bar per game in the colour of its platform, the most hours first, with the median in
 * the figure. The hours are all the player has played, not only up to the 100 %, as the platforms keep them.
 */
export default function CollectionHours({ hours, loading, error, onRetry }: { hours: ReturnType<typeof hoursOf>; loading: boolean; error: boolean; onRetry: () => void }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.charts.hours
  const h = (minutes: number) => `${toHours(minutes).toLocaleString(lang)} ${T.steam.hoursShort}`
  const { list } = hours
  const most = list[0]
  const least = list[list.length - 1]

  return (
    <CollectionChart
      title={t.title}
      figure={list.length ? h(hours.median) : T.collectionPage.pace.noneYet}
      sub={list.length ? t.sub.replace('{total}', h(hours.total)) : undefined}
      line={t.line}
      note={t.note.replace('{n}', String(hours.of)).replace('{total}', String(hours.count))}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={list.length ? undefined : t.empty}
    >
      <CollectionChartLegend sources={[...new Set(list.map((x) => x.game.source))]} />
      <div role="img" aria-label={t.aria.replace('{list}', list.map((x) => `${x.game.title}: ${h(x.minutes)}`).join(', '))} className="flex-1 min-h-32 flex items-end gap-0.5 shadow-hairline-b">
        {list.map(({ game, minutes }) => (
          <div key={game.key} className="flex-1 min-w-0 h-full flex items-end">
            <DataBar axis="y" share={minutes / most.minutes} min={2} tone={game.source} grow className="w-full" />
          </div>
        ))}
      </div>
      {most && (
        <div aria-hidden="true" className="flex justify-between gap-3 text-[0.6875rem] text-text-secondary">
          <span className="truncate">{`${most.game.title}: ${h(most.minutes)}`}</span>
          <span className="truncate text-right">{`${least.game.title}: ${h(least.minutes)}`}</span>
        </div>
      )}
    </CollectionChart>
  )
}
