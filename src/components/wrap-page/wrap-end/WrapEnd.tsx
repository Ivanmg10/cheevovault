'use client'

import type { ReactNode } from 'react'
import Facts from '@/components/ui/Facts'
import Kicker from '@/components/ui/Kicker'
import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'
import WrapCoverStrip from '../wrap-cover-strip/WrapCoverStrip'

/**
 * The end: "Until 2027", with the year in three facts (its achievements, its game, its streak) and six covers, framed
 * in the year's gradient. `children` are the ways out under it (the story's "See your whole year"; slice 4 puts "Share your year" there).
 */
export default function WrapEnd({ view, children }: { view: WrapView; children?: ReactNode }) {
  const { T, lang } = useLanguage()
  const { snapshot, year, wall, byAchievements } = view
  return (
    <section aria-labelledby="wrap-end" className="rounded-card bg-wrap-gradient p-0.5">
      <div className="rounded-[inherit] bg-bg-main p-6 sm:p-10 grid gap-6 lg:grid-cols-2 items-center">
        <div className="flex flex-col gap-4 min-w-0">
          <Kicker tone="accent" size="md">{fill(T.wrap.end.kicker, { year: snapshot.year })}</Kicker>
          <h2 id="wrap-end" className="font-display italic font-extrabold leading-[0.9] pr-3 text-[clamp(3rem,7vw,8rem)]">{fill(T.wrap.end.title, { year: snapshot.year + 1 })}</h2>
          <p className="text-[clamp(1rem,1.5vw,1.5rem)] text-text-secondary flex flex-wrap items-baseline">
            <Facts items={[plural(year.total, T.plurals.achievements, lang), byAchievements?.game.title, year.streak && plural(year.streak.days, T.plurals.streakOf, lang)]} />
          </p>
          {children && <div className="flex flex-wrap gap-3 pt-2">{children}</div>}
        </div>
        <WrapCoverStrip games={wall.slice(0, 6)} height="h-[clamp(6rem,9vw,10rem)] short:h-20" />
      </div>
    </section>
  )
}
