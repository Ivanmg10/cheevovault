'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { useSubject } from '@/context/SubjectContext'
import { formatDay, formatMonth } from '@/utils/dates'
import { gameHref } from '@/utils/gameRef'
import { plural } from '@/utils/utils'
import { gamesOfMonth, gamesOfYear, type CalendarRow, type DatedGame } from '@/utils/collectionStats'
import GameIcon from '@/components/game-icon/GameIcon'
import SectionHead from '@/components/ui/SectionHead'
import ChartTip from '@/components/ui/ChartTip'
import { TabMark } from '@/components/ui/Tabs'
import CollectionTip from '../collection-tip/CollectionTip'
import CollectionTipGames from '../collection-tip-games/CollectionTipGames'

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
// One, two, three or more: the accent at three strengths (the figure inside says the number too).
const SHADE = ['', 'bg-accent/30 text-text-main', 'bg-accent/60 text-text-main', 'bg-accent text-bg-main']
const CELL = 'h-6 any-pointer-coarse:h-9 w-full rounded-cell flex items-center justify-center text-[0.6875rem] font-bold tabular-nums'

/**
 * The year by month calendar of the games at 100 %: a row per year, a cell per month shaded by how many, the
 * year's total at its end. A year (its name, or a month of it with a game) opens its games underneath, newest
 * first. A real table, so a screen reader walks it by year and month; a cell with games is a button.
 */
export default function CollectionCalendar({ rows, dated, thisYear, thisMonth }: { rows: CalendarRow[]; dated: DatedGame[]; thisYear: number; thisMonth: number }) {
  const { T, lang } = useLanguage()
  const subject = useSubject()
  const [year, setYear] = useState(rows[0].year)
  const games = gamesOfYear(dated, year)

  return (
    <div className="flex flex-col gap-3 flex-1">
      <SectionHead title={T.collectionPage.calendar.title} hint={T.collectionPage.calendar.hint} size="lg" />
      <table className="w-full table-fixed border-separate border-spacing-0.5 sm:border-spacing-1">
        <caption className="sr-only">{T.collectionPage.calendar.title}</caption>
        <thead>
          <tr>
            <td className="w-10 sm:w-12" />
            {MONTHS.map((m) => (
              <th key={m} scope="col" className="text-[0.6875rem] font-normal text-text-secondary">
                <span aria-hidden="true">{formatMonth(`2000-${m}`, lang, 'narrow')}</span>
                <span className="sr-only">{formatMonth(`2000-${m}`, lang, 'short')}</span>
              </th>
            ))}
            <td className="w-6 sm:w-8" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const on = row.year === year
            return (
              <tr key={row.year}>
                <th scope="row" className="text-left font-normal">
                  <button type="button" aria-pressed={on} onClick={() => setYear(row.year)} className={`relative tap-target h-6 any-pointer-coarse:h-9 inline-flex items-center gap-1 rounded-chip text-xs cursor-pointer transition-colors focus-ring ${on ? 'font-bold text-accent' : 'font-semibold text-text-secondary hover:text-text-main'}`}>
                    <TabMark on={on} />
                    {row.year}
                  </button>
                </th>
                {row.months.map((n, i) => {
                  const future = row.year === thisYear && i > thisMonth
                  const label = `${formatMonth(`${row.year}-${MONTHS[i]}`, lang)}: ${plural(n, T.plurals.games, lang)}`
                  return (
                    <td key={MONTHS[i]} aria-hidden={future || undefined}>
                      {n > 0 ? (
                        <ChartTip
                          as="button"
                          label={label}
                          onClick={() => setYear(row.year)}
                          className={`${CELL} ${SHADE[Math.min(n, 3)]}`}
                          tip={
                            <CollectionTip title={formatMonth(`${row.year}-${MONTHS[i]}`, lang)} lead={plural(n, T.plurals.games, lang)}>
                              <CollectionTipGames games={gamesOfMonth(dated, row.year, i).map(({ game, day }) => ({ ...game, note: formatDay(day, lang) }))} />
                            </CollectionTip>
                          }
                        >
                          {n}
                        </ChartTip>
                      ) : (
                        <span className={`${CELL} ${future ? 'ring-1 ring-inset ring-ink/[0.06]' : 'bg-ink/5'}`}>
                          <span className="sr-only">{label}</span>
                        </span>
                      )}
                    </td>
                  )
                })}
                <td className="text-right text-xs font-bold tabular-nums text-text-main">{row.total || ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <ul aria-hidden="true" className="flex items-center gap-2.5 text-[0.6875rem] text-text-secondary">
        <li className="flex items-center gap-1"><span className="w-3 h-3 rounded-cell bg-ink/5" />0</li>
        {[1, 2, 3].map((n) => (
          <li key={n} className="flex items-center gap-1">
            <span className={`w-3 h-3 rounded-cell ${SHADE[n].split(' ')[0]}`} />
            {n === 3 ? T.collectionPage.calendar.many : n}
          </li>
        ))}
      </ul>

      <div className="flex-1 min-h-24 border-t border-ink/[0.06] pt-3 flex flex-col gap-2">
        <h3 className="flex items-baseline gap-2 text-[0.8125rem] text-text-secondary">
          <span className="font-display italic font-extrabold text-xl leading-none text-text-main">{year}</span>
          {plural(games.length, T.plurals.games, lang)}
        </h3>
        {games.length === 0 ? (
          <p className="text-[0.8125rem] text-text-secondary">{T.collectionPage.calendar.empty}</p>
        ) : (
          <ul className="flex flex-wrap gap-2 enter-cards">
            {games.map(({ game, day }) => (
              <li key={game.key}>
                <Link href={gameHref(game.source, game.id, subject)} className="flex items-center gap-2 pr-2.5 p-1 rounded-box bg-bg-main hover:bg-ink/5 transition-colors focus-ring">
                  <GameIcon source={game.source} id={game.id} imageUrl={game.imageUrl} size={28} className="w-7 h-7 rounded-chip shrink-0" />
                  <span className="text-xs font-semibold max-w-44 truncate">{game.title}</span>
                  <time dateTime={day} className="text-xs text-text-secondary">{formatDay(day, lang)}</time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
