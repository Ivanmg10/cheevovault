import type { GameSource } from '@/types/game'
import GameIcon from '@/components/game-icon/GameIcon'
import { TOOLTIP_GAMES } from '../collection-growth/collection-growth-tooltip/CollectionGrowthTooltip'

export type TipGame = { key: string; title: string; source: GameSource; id: number; imageUrl?: string; note?: string }

/** Up to three of the games behind a bar, with their cover and a note (a day, the years), then "+N" for the rest. */
export default function CollectionTipGames({ games }: { games: TipGame[] }) {
  if (!games.length) return null
  return (
    <>
      <ul className="flex flex-col gap-1.5">
        {games.slice(0, TOOLTIP_GAMES).map(({ key, title, source, id, imageUrl, note }) => (
          <li key={key} className="flex items-center gap-2 min-w-0">
            <GameIcon source={source} id={id} imageUrl={imageUrl} size={32} className="w-8 h-8 rounded-chip shrink-0" />
            <span className="flex-1 min-w-0 font-semibold text-text-main break-words">{title}</span>
            {note && <span className="text-[0.6875rem] text-text-secondary whitespace-nowrap">{note}</span>}
          </li>
        ))}
      </ul>
      {games.length > TOOLTIP_GAMES && <span className="text-[0.6875rem] text-text-secondary tabular-nums">+{games.length - TOOLTIP_GAMES}</span>}
    </>
  )
}
