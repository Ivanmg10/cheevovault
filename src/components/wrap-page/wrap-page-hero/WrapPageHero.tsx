'use client'

import Kicker from '@/components/ui/Kicker'
import { useLanguage } from '@/context/LanguageContext'
import WrapCover from '../wrap-cover/WrapCover'
import { formatDate } from '@/utils/dates'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { fill, listOf } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'

/**
 * The page's top: the year's title in the display italic, who sees it, and the year's biggest covers. A player who joined
 * this year gets "Your first days" and the day they began instead of the year's span. The year's gradient is the rule over it.
 */
export default function WrapPageHero({ view }: { view: WrapView }) {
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
        <h1 id="wrap-title" className="font-display italic font-extrabold leading-[0.88] pr-3 text-[clamp(3.5rem,7.4vw,8.5rem)] uhd:text-[12rem] short:text-[3.5rem]">
          {joined ? T.wrap.titleNew : fill(T.wrap.title, { year: snapshot.year })}
        </h1>
        <p className="text-[clamp(1rem,1.6vw,1.5rem)] uhd:text-[2rem] text-text-secondary max-w-prose">{line}</p>
        {/* Slice 3 puts "Watch the story again" here and slice 4 "Share": they are not built yet, so no button stands in for them. */}
      </div>
      <ul aria-hidden="true" className="enter-rows flex flex-wrap items-end justify-center gap-2.5 min-w-0">
        {wall.map((game) => (
          <li key={`${game.source}:${game.id}`}>
            <WrapCover game={game} className="h-[clamp(6rem,9vw,10rem)] uhd:h-56 short:h-20" />
          </li>
        ))}
      </ul>
    </header>
  )
}
