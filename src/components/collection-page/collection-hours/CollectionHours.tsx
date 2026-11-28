'use client'

import { useLanguage } from '@/context/LanguageContext'
import type { hoursOf } from '@/utils/collectionCharts'
import { formatDay } from '@/utils/dates'
import { formatPlaytime } from '@/utils/steamFeed'
import ChartTip, { ChartHits } from '@/components/ui/ChartTip'
import DataBar from '@/components/ui/DataBar'
import Facts from '@/components/ui/Facts'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionChartLegend from '../collection-chart-legend/CollectionChartLegend'
import CollectionTip from '../collection-tip/CollectionTip'
import CollectionTipPlatform from '../collection-tip-platform/CollectionTipPlatform'

/** Whole hours, at least one: a game of a few minutes is not "0 h". */
const toHours = (minutes: number) => Math.max(1, Math.round(minutes / 60))

/**
 * "The hours of each 100 %": a bar per game in the colour of its platform, the most hours first, with the median in
 * the figure. They are the hours the game had when it got to 100 %, from the totals the app kept by day; a game
 * finished before they were kept is unknown, and the note and the empty state say so, never a lifetime total.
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
      figure={list.length ? h(hours.median) : t.unknown}
      sub={list.length ? t.sub.replace('{total}', h(hours.total)) : undefined}
      line={t.line}
      note={t.note.replace('{n}', String(hours.of)).replace('{total}', String(hours.count))}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={list.length ? undefined : t.empty}
    >
      <CollectionChartLegend sources={[...new Set(list.map((x) => x.game.source))]} />
      <ChartHits label={t.aria.replace('{list}', list.map((x) => `${x.game.title}: ${h(x.minutes)}`).join(', '))} className="flex-1 min-h-32 flex items-end gap-0.5 shadow-hairline-b">
        {list.map(({ game, minutes, day }, i) => (
          <ChartTip
            key={game.key}
            label={`${game.title}: ${h(minutes)}`}
            index={i}
            className="flex-1 min-w-0 h-full flex items-end"
            tip={
              <CollectionTip title={game.title} lead={<Facts items={[t.tip.replace('{time}', formatPlaytime(minutes, T.steam, lang)), formatDay(day, lang)]} />}>
                <CollectionTipPlatform source={game.source} />
              </CollectionTip>
            }
          >
            <DataBar axis="y" share={minutes / most.minutes} min={2} tone={game.source} grow className="w-full" />
          </ChartTip>
        ))}
      </ChartHits>
      {most && (
        <div aria-hidden="true" className="flex justify-between gap-3 text-[0.6875rem] text-text-secondary">
          <span className="truncate">{`${most.game.title}: ${h(most.minutes)}`}</span>
          <span className="truncate text-right">{`${least.game.title}: ${h(least.minutes)}`}</span>
        </div>
      )}
    </CollectionChart>
  )
}
