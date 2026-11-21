'use client'

import Facts from '@/components/ui/Facts'
import Figure from '@/components/ui/Figure'
import { CountUp } from '@/components/ui/CountUp'
import { useLanguage } from '@/context/LanguageContext'
import { formatDate } from '@/utils/dates'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { plural } from '@/utils/utils'
import { fill, listOf } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import { WRAP_LINE } from '../wrapStyles'

/**
 * "Your year": the year's achievements as the page's biggest figure, the days with one and the consoles on RA, then after a
 * rule "Your games": how many were played and how many were new this year, as a second level of large figures.
 */
export default function WrapYearTotal({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const { year, snapshot, platforms } = view
  const consoles = snapshot.ra?.consoles.length ?? 0
  const gamesOn = (p: (typeof platforms)[number]) => snapshot.games.filter((g) => g.source === p).length
  const joined = snapshot.joinedThisYear && year.first ? formatDate(year.first[0] * 1000, lang) : null

  return (
    <WrapBlock
      kicker={T.wrap.year.earned}
      size="big"
      title={
        <>
          <CountUp value={year.total} locale={lang} />
          <span className="text-[clamp(1.5rem,3.4vw,3.5rem)] uhd:text-[5rem] leading-none">{plural(year.total, T.plurals.achievementsWord, lang)}</span>
        </>
      }
    >
      <p className={`${WRAP_LINE} flex flex-wrap items-baseline`}>
        <Facts items={[plural(year.activeDays, T.wrap.plurals.activeDays, lang), consoles > 0 && fill(T.wrap.year.onRa, { consoles: plural(consoles, T.wrap.plurals.consoles, lang) })]} />
      </p>
      {platforms.includes('psn') && <p className="text-sm text-text-secondary">{T.wrap.year.trophyNote}</p>}
      <div className="mt-2 pt-5 shadow-hairline-t grid grid-cols-2 gap-x-8 gap-y-4 max-w-4xl">
        <Figure
          look="display"
          label={T.wrap.year.gamesPlayed}
          value={snapshot.gamesPlayed}
          sub={listOf(platforms.map((p) => fill(T.wrap.year.onPlatform, { n: gamesOn(p).toLocaleString(lang), platform: PLATFORM_NAME[p] })), lang)}
        />
        <Figure
          look="display"
          label={T.wrap.year.gamesNew}
          value={snapshot.gamesNew}
          tone="accent"
          sub={joined ? fill(T.wrap.year.allSince, { date: joined }) : fill(T.wrap.year.startedIn, { year: snapshot.year })}
        />
      </div>
    </WrapBlock>
  )
}
