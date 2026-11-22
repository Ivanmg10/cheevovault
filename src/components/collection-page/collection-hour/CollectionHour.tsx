'use client'

import { useLanguage } from '@/context/LanguageContext'
import { SLOT_HOURS, type hourSlots } from '@/utils/collectionCharts'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionBars from '../collection-bars/CollectionBars'

/**
 * "What time you finish": games at 100 % in each three-hour slot of the day, by the hour of the last achievement on
 * the reader's clock, the busiest slot in the accent and in the figure.
 */
export default function CollectionHour({ slots, count }: { slots: ReturnType<typeof hourSlots>; count: number }) {
  const { T } = useLanguage()
  const t = T.collectionPage.charts.hour
  const range = (i: number) => ({ from: String(i * SLOT_HOURS), to: String((i + 1) * SLOT_HOURS) })
  const top = range(slots.top)

  return (
    <CollectionChart
      title={t.title}
      figure={slots.total ? t.of.replace('{n}', String(slots.counts[slots.top])).replace('{total}', String(slots.total)) : T.collectionPage.pace.noneYet}
      sub={slots.total ? t.sub.replace('{from}', top.from).replace('{to}', top.to) : undefined}
      line={t.line}
      note={t.note.replace('{n}', String(slots.total)).replace('{total}', String(count))}
      empty={slots.total ? undefined : t.empty}
    >
      <CollectionBars
        fill
        label={t.aria.replace('{list}', slots.counts.map((n, i) => t.slot.replace('{from}', range(i).from).replace('{to}', range(i).to).replace('{n}', String(n))).join(', '))}
        bars={slots.counts.map((n, i) => ({ key: i, label: `${range(i).from}-${range(i).to}`, count: n, accent: n > 0 && i === slots.top }))}
      />
    </CollectionChart>
  )
}
