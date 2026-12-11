'use client'

import { useLanguage } from '@/context/LanguageContext'
import { formatDay, formatMonth } from '@/utils/dates'
import { plural } from '@/utils/utils'
import type { monthTotals } from '@/utils/collectionCharts'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionBars from '../collection-bars/CollectionBars'
import CollectionTip from '../collection-tip/CollectionTip'
import CollectionTipGames from '../collection-tip-games/CollectionTipGames'

// Any year: the months only give their names in the reader's language.
const A_YEAR = '2026'
const monthKey = (i: number) => `${A_YEAR}-${String(i + 1).padStart(2, '0')}`

/** "Your months of the year": a bar per month, adding up the years, the months with the most in the accent and in the figure. */
export default function CollectionMonths({ months }: { months: ReturnType<typeof monthTotals> }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.charts.months
  const name = (i: number) => formatMonth(monthKey(i), lang, 'name')
  const short = (i: number) => formatMonth(monthKey(i), lang, 'short')
  const tops = new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(months.top.map((i) => name(i).toLocaleLowerCase(lang)))

  return (
    <CollectionChart
      title={t.title}
      figure={months.top.length ? tops : T.collectionPage.pace.noneYet}
      sub={months.top.length ? (months.top.length === 1 ? t.subOne : t.subMany).replace('{n}', String(months.max)) : undefined}
      line={t.line}
      note={t.note}
      empty={months.top.length ? undefined : T.collectionPage.calendar.none}
    >
      <CollectionBars
        fill
        label={t.aria.replace('{list}', months.counts.map((n, i) => `${name(i)}: ${n}`).join(', '))}
        bars={months.counts.map((n, i) => ({
          key: i,
          label: short(i),
          count: n,
          accent: months.top.includes(i),
          name: `${name(i)}: ${n}`,
          tip: (
            <CollectionTip title={name(i)} lead={plural(n, T.plurals.games, lang)}>
              <CollectionTipGames games={months.games[i].map(({ game, day }) => ({ ...game, note: formatDay(day, lang) }))} />
            </CollectionTip>
          ),
        }))}
      />
    </CollectionChart>
  )
}
