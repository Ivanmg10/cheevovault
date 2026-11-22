'use client'

import { useLanguage } from '@/context/LanguageContext'
import { formatDay, weekDays } from '@/utils/dates'
import { plural } from '@/utils/utils'
import SectionHead from '@/components/ui/SectionHead'
import CollectionBars from '../collection-bars/CollectionBars'
import CollectionTip from '../collection-tip/CollectionTip'

// Any Monday: the week's days only give their names in the reader's language.
const A_MONDAY = '2026-11-16'

/** The weekday you finish games on: a bar per day, Monday first, the most frequent one in the accent. */
export default function CollectionWeekday({ counts }: { counts: number[] }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.weekday
  const days = weekDays(A_MONDAY)
  const names = days.map((day) => formatDay(day, lang, { weekday: 'short' }))
  const full = days.map((day) => formatDay(day, lang, { weekday: 'long' }))
  const top = Math.max(...counts)

  return (
    <div className="flex flex-col gap-3 flex-1">
      <SectionHead title={t.title} size="lg" />
      <div className="flex-1 flex flex-col gap-3">
        <CollectionBars
          fill
          label={t.aria.replace('{list}', names.map((n, i) => `${n}: ${counts[i]}`).join(', '))}
          bars={names.map((label, i) => ({ key: i, label, count: counts[i], accent: top > 0 && counts[i] === top, name: `${full[i]}: ${counts[i]}`, tip: <CollectionTip title={full[i]} lead={plural(counts[i], T.plurals.games, lang)} /> }))}
        />
        <p className="text-[0.6875rem] text-text-secondary">{t.note}</p>
      </div>
    </div>
  )
}
