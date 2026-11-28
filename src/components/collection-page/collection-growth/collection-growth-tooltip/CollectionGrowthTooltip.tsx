'use client'

import { useLanguage } from '@/context/LanguageContext'
import { formatDay, formatMonth } from '@/utils/dates'
import type { GrowthPoint } from '@/utils/collectionStats'
import GameIcon from '@/components/game-icon/GameIcon'
import Facts from '@/components/ui/Facts'
import { LINE_TOOLTIP } from '@/components/achivements-line-chart/achivements-line-chart-tooltip/AchivementsLineChartTooltip'

/** Games shown under a month before "and N more". */
export const TOOLTIP_GAMES = 3

/**
 * The month under the pointer (or the arrow keys) on the growth line: its name, how many games it added and how many
 * the collection had by its end, and up to three of its games with their cover and day.
 */
export default function CollectionGrowthTooltip({ active, payload }: { active?: boolean; payload?: { payload: GrowthPoint }[] }) {
  const { T, lang } = useLanguage()
  const point = active ? payload?.[0]?.payload : undefined
  if (!point) return null
  const t = T.collectionPage.growth

  return (
    <div className={`${LINE_TOOLTIP} w-64 gap-2 p-3`}>
      <span className="text-sm font-bold text-text-main">{formatMonth(point.month, lang)}</span>
      <span className="flex flex-wrap items-baseline text-text-secondary">
        <Facts
          items={[
            <span key="m"><span className="text-[0.9375rem] font-bold text-accent tabular-nums">+{point.added.toLocaleString(lang)}</span> {t.inMonth}</span>,
            <span key="t"><span className="text-[0.9375rem] font-bold text-text-main tabular-nums">{point.total.toLocaleString(lang)}</span> {t.inTotal}</span>,
          ]}
        />
      </span>
      {point.games.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {point.games.slice(0, TOOLTIP_GAMES).map(({ game, day }) => (
            <li key={game.key} className="flex items-center gap-2 min-w-0">
              <GameIcon source={game.source} id={game.id} imageUrl={game.imageUrl} size={32} className="w-8 h-8 rounded-chip shrink-0" />
              <span className="flex-1 min-w-0 truncate font-semibold text-text-main">{game.title}</span>
              <span className="text-[0.6875rem] text-text-secondary">{formatDay(day, lang)}</span>
            </li>
          ))}
        </ul>
      )}
      {point.games.length > TOOLTIP_GAMES && <span className="text-[0.6875rem] text-text-secondary">{t.more.replace('{n}', String(point.games.length - TOOLTIP_GAMES))}</span>}
    </div>
  )
}
