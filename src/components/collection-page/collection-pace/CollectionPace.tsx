'use client'

import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import type { Pace } from '@/utils/collectionStats'
import { CountUp } from '@/components/ui/CountUp'
import Figure from '@/components/ui/Figure'
import Kicker from '@/components/ui/Kicker'
import SectionHead from '@/components/ui/SectionHead'
import CollectionBars from '../collection-bars/CollectionBars'
import CollectionTip from '../collection-tip/CollectionTip'

// Two figures to a row, the mark never first in a row.
const TWO_BY_TWO = 'grid grid-cols-2 gap-y-3 [&>:nth-child(2n+1)>[data-figure-mark]]:hidden'

/**
 * "This year": how many games at 100 % so far in the display italic, this year's pace against the past and where it
 * is heading, and a little bar per year at the bottom (this year in the accent, the others quiet; upright, as data).
 */
export default function CollectionPace({ pace, years }: { pace: Pace; years: { year: number; count: number }[] }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.pace
  const days = (n: number) => plural(n, T.plurals.days, lang)
  const fill = (text: string) => text.replace('{year}', String(pace.year))

  return (
    <div className="flex flex-col gap-4 flex-1">
      <SectionHead title={t.title} size="lg" />
      <p className="flex items-baseline gap-2.5">
        <span className="font-display italic font-extrabold text-[clamp(3.5rem,5vw,5rem)] leading-[0.9] pr-1 tabular-nums text-accent"><CountUp value={pace.count} locale={lang} /></span>
        <span className="text-sm text-text-main">{fill(plural(pace.count, t.gamesIn, lang))}</span>
      </p>
      <div className={TWO_BY_TWO}>
        <Figure label={t.bestBefore} value={pace.bestBefore?.count ?? t.noneYet} sub={pace.bestBefore ? String(pace.bestBefore.year) : undefined} />
        <Figure label={fill(t.projection)} value={pace.projection ?? t.noneYet} sub={pace.projection === null ? undefined : t.projectionSub} />
        <Figure label={t.sinceLast} value={pace.daysSinceLast === null ? t.noneYet : days(pace.daysSinceLast)} sub={pace.last?.game.title} />
        <Figure label={fill(t.averageGap)} value={pace.averageGap === null ? t.needTwo : days(pace.averageGap)} sub={pace.averageGap === null ? undefined : t.averageGapSub} />
      </div>

      <div className="flex-1 flex flex-col gap-1.5">
        <Kicker>{t.byYear}</Kicker>
        <CollectionBars
          fill
          label={t.byYearAria.replace('{list}', years.map((y) => `${y.year}: ${y.count}`).join(', '))}
          bars={years.map(({ year, count }) => ({ key: year, label: `'${String(year).slice(2)}`, count, accent: year === pace.year, name: `${year}: ${count}`, tip: <CollectionTip title={String(year)} lead={plural(count, T.plurals.games, lang)} /> }))}
        />
      </div>
    </div>
  )
}
