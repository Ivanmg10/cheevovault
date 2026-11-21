'use client'

import DateText from '@/components/ui/DateText'
import Facts from '@/components/ui/Facts'
import Kicker from '@/components/ui/Kicker'
import { useLanguage } from '@/context/LanguageContext'
import { PLATFORM_NAME } from '@/utils/gameRef'
import type { WrapUnlock } from '@/types/wrap'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import WrapCover from '../wrap-cover/WrapCover'

/**
 * "The first and the last": the year's first and last unlock, each with its game's cover, its name and its day. The snapshot
 * keeps an unlock as a game and a key, not its title, so the game is what it can say.
 */
export default function WrapEnds({ view }: { view: WrapView }) {
  const { T } = useLanguage()
  const { first, last } = view.year
  const ends: [string, WrapUnlock | null][] = [[T.wrap.rhythm.first, first], [T.wrap.rhythm.last, last]]
  const found = ends.flatMap(([label, u]) => {
    const game = u && view.snapshot.games.find((g) => g.source === u[1] && g.id === u[2])
    return game && u ? [{ label, game, t: u[0] }] : []
  })
  if (!found.length) return null

  return (
    <WrapBlock kicker={T.wrap.rhythm.firstLast}>
      <ul className="enter-rows grid gap-4 sm:grid-cols-2">
        {found.map(({ label, game, t }) => (
          <li key={label} className="rounded-tile bg-bg-main ring-1 ring-ink/[0.06] flex items-center gap-5 p-4 sm:p-5 min-w-0">
            <WrapCover game={game} className="h-[clamp(6.5rem,11vw,11rem)]" />
            <div className="flex flex-col gap-1 min-w-0">
              <Kicker tone="accent">{label}</Kicker>
              <span className="font-display italic font-extrabold leading-none pr-2 text-[clamp(1.375rem,2.4vw,2.75rem)] line-clamp-3">{game.title}</span>
              <span className="text-sm text-text-secondary flex flex-wrap items-center">
                <Facts items={[<DateText key="date" value={new Date(t * 1000).toISOString()} />, PLATFORM_NAME[game.source]]} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </WrapBlock>
  )
}
