'use client'

import DateText from '@/components/ui/DateText'
import Facts from '@/components/ui/Facts'
import { CountUp } from '@/components/ui/CountUp'
import Tag, { type TagTone } from '@/components/ui/Tag'
import { useScrollFade } from '@/hooks/useScrollFade'
import { useLanguage } from '@/context/LanguageContext'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import type { GameSource } from '@/types/game'
import type { WrapCompletionKind } from '@/types/wrap'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import WrapCover from '../wrap-cover/WrapCover'

const KIND_TONE: Record<WrapCompletionKind, TagTone> = { mastery: 'hardcore', completion: 'info', platinum: 'sky', perfect: 'hardcore' }

/**
 * "Fully finished": every 100 % of the year, in order of date, top to bottom in a box that scrolls and fades where it is cut.
 * Each one wears what finished it: a mastery, a completion, a platinum or a perfect game, with its day and platform.
 * With `source`, only that platform's, for its chapter ("Finished on PlayStation"). Nothing when there are none.
 */
export default function WrapFinished({ view, source }: { view: WrapView; source?: GameSource }) {
  const { T, lang } = useLanguage()
  const { ref, fade } = useScrollFade({ axis: 'y' })
  const finished = source ? view.finished.filter((g) => g.source === source) : view.finished
  const kicker = source ? fill(T.wrap.games.finishedOn, { platform: PLATFORM_NAME[source] }) : T.wrap.games.finished
  if (finished.length === 0) return null

  return (
    <WrapBlock
      kicker={kicker}
      size="big"
      title={
        <>
          <CountUp value={finished.length} locale={lang} />
          <span className="text-[clamp(1.5rem,3.4vw,3.5rem)] leading-none">{plural(finished.length, T.wrap.plurals.games100, lang)}</span>
        </>
      }
    >
      <div
        ref={ref}
        role="region"
        tabIndex={0}
        aria-label={`${kicker}, ${T.wrap.games.finishedLine.replace(/[.。]$/, '')}`}
        className={`max-h-[clamp(18rem,44vh,32rem)] overflow-y-auto overscroll-contain focus-ring rounded-tile pb-12 ${fade}`}
      >
        <ul className="enter-rows flex flex-wrap items-start gap-x-4 gap-y-5">
          {finished.map((g) => (
            <li key={`${g.source}:${g.id}`} className="w-28 flex flex-col gap-1.5 min-w-0">
              <WrapCover game={g} className="h-[clamp(7rem,12vw,11rem)]" />
              <Tag tone={KIND_TONE[g.kind]} className="self-start">{T.wrap.games.kinds[g.kind]}</Tag>
              <span className="line-clamp-2 text-xs font-bold leading-tight">{g.title}</span>
              <span className="text-xs text-text-secondary flex flex-wrap items-center">
                <Facts items={[<DateText key="date" value={g.at} />, PLATFORM_NAME[g.source]]} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </WrapBlock>
  )
}
