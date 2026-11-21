'use client'

import DateText from '@/components/ui/DateText'
import Facts from '@/components/ui/Facts'
import Kicker from '@/components/ui/Kicker'
import { useLanguage } from '@/context/LanguageContext'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { unlockName } from '@/utils/wrapUnlocks'
import type { WrapUnlock } from '@/types/wrap'
import type { WrapView } from '@/utils/wrapView'
import WrapBadge from '../wrap-badge/WrapBadge'
import WrapBlock from '../wrap-block/WrapBlock'
import WrapCover from '../wrap-cover/WrapCover'

/**
 * "The first and the last": the year's first and last unlock (after the page's own zone trim), each with the achievement's
 * badge and title, then its game, day and platform. The snapshot names only the window's first and last few unlocks
 * (`named`); one it does not name falls back to its game's cover and title.
 */
export default function WrapEnds({ view }: { view: WrapView }) {
  const { T } = useLanguage()
  const { first, last } = view.year
  const ends: [string, WrapUnlock | null][] = [[T.wrap.rhythm.first, first], [T.wrap.rhythm.last, last]]
  const found = ends.flatMap(([label, u]) => {
    const game = u && view.snapshot.games.find((g) => g.source === u[1] && g.id === u[2])
    return game && u ? [{ label, game, t: u[0], name: view.snapshot.named?.[unlockName(u[1], u[2], u[3])] }] : []
  })
  if (!found.length) return null

  return (
    <WrapBlock kicker={T.wrap.rhythm.firstLast}>
      <ul className="enter-rows grid gap-4 sm:grid-cols-2">
        {found.map(({ label, game, t, name }) => (
          <li key={label} className="rounded-tile bg-bg-main ring-1 ring-ink/[0.06] flex items-center gap-5 p-4 sm:p-5 min-w-0">
            {name ? <WrapBadge src={name.badge} source={game.source} className="size-[clamp(5.5rem,9vw,9rem)]" /> : <WrapCover game={game} className="h-[clamp(6.5rem,11vw,11rem)]" />}
            <div className="flex flex-col gap-1 min-w-0">
              <Kicker tone="accent">{label}</Kicker>
              <span className="font-display italic font-extrabold leading-none pr-2 text-[clamp(1.375rem,2.4vw,2.75rem)] line-clamp-3">{name?.title ?? game.title}</span>
              <span className="text-sm text-text-secondary flex flex-wrap items-center">
                <Facts items={[name && game.title, <DateText key="date" value={new Date(t * 1000).toISOString()} />, PLATFORM_NAME[game.source]]} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </WrapBlock>
  )
}
