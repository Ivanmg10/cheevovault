'use client'

import { IconPlayerPlay } from '@tabler/icons-react'
import Button from '@/components/ui/Button'
import Kicker from '@/components/ui/Kicker'
import { useLanguage } from '@/context/LanguageContext'
import WrapCoverStrip from '../wrap-cover-strip/WrapCoverStrip'
import { formatDate } from '@/utils/dates'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { fill, listOf } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'

/**
 * The page's top: the year's title in the display italic, who sees it, and the year's biggest covers. A player who joined
 * this year gets "Your first days" and the day they began instead of the year's span. The year's gradient is the rule over it.
 * With `onReplay` it offers to watch the story again (the page does; the story's own intro, which reuses this top, does not).
 */
export default function WrapPageHero({ view, onReplay }: { view: WrapView; onReplay?: () => void }) {
  const { T, lang } = useLanguage()
  const { snapshot, year, wall, platforms } = view
  const joined = snapshot.joinedThisYear && year.first ? formatDate(year.first[0] * 1000, lang) : null
  const line = joined
    ? fill(T.wrap.lineNew, { date: joined })
    : fill(T.wrap.line, { platforms: listOf(platforms.map((p) => PLATFORM_NAME[p]), lang) })

  return (
    <header aria-labelledby="wrap-title" className="grid gap-6 lg:gap-12 lg:grid-cols-2 items-center">
      <div className="enter-rows flex flex-col gap-4 min-w-0">
        <span aria-hidden="true" className="block h-1.5 w-24 rounded-(--bar-radius) bg-wrap-gradient enter-rise [--i:0]" />
        <Kicker tone="accent" size="md">{T.wrap.kicker}</Kicker>
        <h1 id="wrap-title" className="font-display italic font-extrabold leading-[0.88] pr-3 text-[clamp(3.5rem,7.4vw,8.5rem)] short:text-[3.5rem]">
          {joined ? T.wrap.titleNew : fill(T.wrap.title, { year: snapshot.year })}
        </h1>
        <p className="text-[clamp(1rem,1.6vw,1.5rem)] text-text-secondary max-w-prose">{line}</p>
        {onReplay && (
          <div className="enter-rise [--i:3] flex flex-wrap gap-3 pt-2">
            <Button variant="secondary" onClick={onReplay}>
              <IconPlayerPlay size={16} aria-hidden="true" />
              {T.wrap.story.replay}
            </Button>
          </div>
        )}
      </div>
      <WrapCoverStrip games={wall} height="h-[clamp(6rem,9vw,10rem)] short:h-20" />
    </header>
  )
}
