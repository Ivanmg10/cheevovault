'use client'

import DataBar from '@/components/ui/DataBar'
import { useLanguage } from '@/context/LanguageContext'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import { mostUnlocked } from '@/utils/wrapYear'
import type { GameSource } from '@/types/game'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import WrapCover from '../wrap-cover/WrapCover'
import { PLATFORM_TEXT, PLATFORM_VAR, WRAP_LINE } from '../wrapStyles'

/**
 * The curtain of a platform's chapter: its name huge in its own colour, a strip in that colour, how much the year held
 * there and the covers of its biggest games. `n` of `total` says which chapter of the page it is.
 */
export default function WrapChapter({ view, source, n, total, unlocks }: { view: WrapView; source: GameSource; n: number; total: number; unlocks: number }) {
  const { T, lang } = useLanguage()
  const games = view.snapshot.games.filter((g) => g.source === source)
  const wall = mostUnlocked(games, source, 5)

  return (
    <WrapBlock
      kicker={`${T.wrap.platforms.chapter} (${fill(T.wrap.platforms.chapterOf, { n, total })})`}
      title={<span className={`${PLATFORM_TEXT[source]} text-[clamp(2.25rem,7vw,7rem)] uhd:text-[9rem] break-words`}>{PLATFORM_NAME[source]}</span>}
    >
      <DataBar share={1} color={PLATFORM_VAR[source]} grow className="h-3 sm:h-4 max-w-3xl" />
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <p className={`${WRAP_LINE} max-w-prose`}>
          {fill(T.wrap.platforms.chapterLine, { achievements: plural(unlocks, T.plurals.achievements, lang), games: plural(games.length, T.plurals.games, lang) })}
        </p>
        <ul aria-hidden="true" className="enter-rows flex items-end gap-2.5">
          {wall.map((g) => (
            <li key={g.id}>
              <WrapCover game={g} className="h-[clamp(5rem,8vw,9rem)] short:h-16" />
            </li>
          ))}
        </ul>
      </div>
    </WrapBlock>
  )
}
