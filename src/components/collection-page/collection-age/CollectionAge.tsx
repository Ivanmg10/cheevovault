'use client'

import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import { AGE_BUCKETS, AGE_STEP, type agesOf } from '@/utils/collectionCharts'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionBars from '../collection-bars/CollectionBars'
import CollectionTip from '../collection-tip/CollectionTip'
import CollectionTipGames from '../collection-tip-games/CollectionTipGames'

/**
 * "The retro side": how old each game was when it got to 100 %, in steps of five years, with the median age in the
 * figure and its step in the accent. Only the games with a known release year are in it, and the note says how many.
 */
export default function CollectionAge({ ages, loading, error, onRetry, className }: { ages: ReturnType<typeof agesOf>; loading: boolean; error: boolean; onRetry: () => void; className?: string }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.charts.age
  const last = AGE_BUCKETS - 1
  const from = (i: number) => i * AGE_STEP
  const label = (i: number) => (i === last ? `${from(i)}+` : `${from(i)}-${from(i) + AGE_STEP - 1}`)
  const aria = (n: number, i: number) => (i === last ? t.open : t.bucket).replace('{from}', String(from(i))).replace('{to}', String(from(i) + AGE_STEP - 1)).replace('{n}', String(n))
  const middle = ages.median === null ? -1 : Math.min(Math.floor(ages.median / AGE_STEP), last)

  return (
    <CollectionChart
      title={t.title}
      figure={ages.median === null ? T.collectionPage.pace.noneYet : plural(ages.median, t.figure, lang)}
      sub={ages.median === null ? undefined : t.sub}
      line={t.line}
      note={t.note.replace('{n}', String(ages.of)).replace('{total}', String(ages.count))}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={ages.of ? undefined : t.empty}
      className={className}
    >
      <CollectionBars
        fill
        label={t.aria.replace('{list}', ages.counts.map((n, i) => aria(n, i)).join(', '))}
        bars={ages.counts.map((n, i) => ({
          key: i,
          label: label(i),
          count: n,
          accent: n > 0 && i === middle,
          name: aria(n, i),
          tip: (
            <CollectionTip title={`${label(i)} ${t.unit}`} lead={plural(n, T.plurals.games, lang)}>
              <CollectionTipGames games={ages.games[i].map(({ game, release, finish }) => ({ ...game, note: `${release} → ${finish}` }))} />
            </CollectionTip>
          ),
        }))}
      />
      <p aria-hidden="true" className="text-right text-[0.6875rem] text-text-secondary">{t.unit}</p>
    </CollectionChart>
  )
}
