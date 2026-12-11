'use client'

import DateText from '@/components/ui/DateText'
import Facts from '@/components/ui/Facts'
import { CountUp } from '@/components/ui/CountUp'
import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import type { WrapRaBlock } from '@/types/wrap'
import WrapBadge from '../wrap-badge/WrapBadge'
import WrapBlock from '../wrap-block/WrapBlock'

/** "The most valuable achievement": the one worth the most points among the year's hardcore unlocks, its badge, its points and its game. */
export default function WrapRaValuable({ ra, wide = false }: { ra: WrapRaBlock; wide?: boolean }) {
  const { T, lang } = useLanguage()
  const best = ra.mostValuable
  if (!best) return null

  return (
    <WrapBlock source="ra" kicker={T.wrap.platforms.valuable} wide={wide}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <WrapBadge src={best.badge} source="ra" className="size-[clamp(5rem,10vw,9rem)]" />
        <div className="flex flex-col gap-1.5 min-w-0 flex-1 basis-48">
          <p className="font-display italic font-extrabold leading-[0.9] pr-2 text-[clamp(2.5rem,6vw,5.5rem)] tabular-nums text-ra-gold">
            <CountUp value={best.points} locale={lang} />
            <span className="ml-3 text-[0.4em] text-text-main">{plural(best.points, T.plurals.pointsLabel, lang)}</span>
          </p>
          <p className="font-display italic font-extrabold leading-none pr-2 text-[clamp(1.25rem,2.4vw,2.5rem)]">{best.title}</p>
          <p className="text-sm text-text-secondary flex flex-wrap items-center">
            <Facts items={[best.gameTitle, <DateText key="date" value={new Date(best.t * 1000).toISOString()} />]} />
          </p>
        </div>
      </div>
    </WrapBlock>
  )
}
