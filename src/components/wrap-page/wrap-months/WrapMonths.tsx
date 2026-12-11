'use client'

import DataBar from '@/components/ui/DataBar'
import Facts from '@/components/ui/Facts'
import { CountUp } from '@/components/ui/CountUp'
import { useLanguage } from '@/context/LanguageContext'
import { formatDay, formatWeekdayDay } from '@/utils/dates'
import { plural } from '@/utils/utils'
import { fill, spanText } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import { WRAP_LINE } from '../wrapStyles'

/**
 * "Your best day": its count as the figure, the game it went to, the best week and month, and the months as upright bars
 * (the best one in the accent). The chart reads as one picture with its own text; the figures are written beside it.
 */
export default function WrapMonths({ view, wide = false }: { view: WrapView; wide?: boolean }) {
  const { T, lang } = useLanguage()
  const { year, snapshot } = view
  const best = year.bestDay
  if (!best) return null
  const monthDay = (m: number) => `${snapshot.year}-${String(m + 1).padStart(2, '0')}-01`
  const max = Math.max(...year.months, 1)
  const game = snapshot.games.find((g) => g.source === best.top.source && g.id === best.top.gameId)
  const date = formatWeekdayDay(best.day, lang)
  const line = !game ? date : best.top.n === best.n ? fill(T.wrap.rhythm.allIn, { date, game: game.title }) : best.top.n * 2 >= best.n ? fill(T.wrap.rhythm.mostlyIn, { date, game: game.title }) : date
  const facts = [
    year.bestWeek && fill(T.wrap.rhythm.bestWeek, { span: spanText(year.bestWeek.from, year.bestWeek.to, T.wrap, lang), n: year.bestWeek.n.toLocaleString(lang) }),
    year.bestMonth !== null && fill(T.wrap.rhythm.bestMonth, { month: formatDay(monthDay(year.bestMonth), lang, { month: 'long' }), n: year.months[year.bestMonth].toLocaleString(lang) }),
  ]
  const list = year.months.map((n, m) => `${formatDay(monthDay(m), lang, { month: 'short' })} ${n.toLocaleString(lang)}`).join(', ')

  return (
    <WrapBlock kicker={T.wrap.rhythm.bestDay} wide={wide} size="big" title={<><CountUp value={best.n} locale={lang} /><span className="text-[clamp(1.5rem,3.4vw,3.5rem)] leading-none">{plural(best.n, T.plurals.achievementsWord, lang)}</span></>}>
      <p className={WRAP_LINE}>{line}</p>
      <p className="text-sm text-text-secondary flex flex-wrap items-baseline">
        <Facts items={facts} />
      </p>
      <div role="img" aria-label={fill(T.wrap.rhythm.monthsAria, { list })} className="flex flex-col gap-2 mt-2">
        <div aria-hidden="true" className="flex items-end gap-1.5 h-[clamp(7rem,14vh,12rem)]">
          {year.months.map((n, m) => (
            <span key={m} className="flex-1 h-full flex items-end">
              <DataBar axis="y" share={n / max} tone={m === year.bestMonth ? 'accent' : 'muted'} min={2} grow className="w-full" style={{ '--i': m } as React.CSSProperties} />
            </span>
          ))}
        </div>
        <div aria-hidden="true" className="flex gap-1.5 text-[0.6875rem] font-semibold text-text-secondary">
          {year.months.map((_, m) => (
            <span key={m} className={`flex-1 text-center ${m === year.bestMonth ? 'text-accent' : ''}`}>{formatDay(monthDay(m), lang, { month: 'narrow' })}</span>
          ))}
        </div>
      </div>
    </WrapBlock>
  )
}
