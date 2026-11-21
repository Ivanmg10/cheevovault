'use client'

import { useMemo } from 'react'
import { useScrollFade } from '@/hooks/useScrollFade'
import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import { heatLevel, heatWeeks } from '@/utils/wrapYear'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'

const LEVELS = ['bg-ink/[0.06]', 'bg-accent/30', 'bg-accent/55', 'bg-accent/80', 'bg-accent']

/** "Your year, day by day": a calendar of the year, a cell a day, in four steps of the accent. It scrolls sideways on a narrow screen and fades where it is cut. */
export default function WrapHeat({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const { ref, fade } = useScrollFade()
  const { year, snapshot } = view
  const weeks = useMemo(() => heatWeeks(year.perDay, snapshot.year), [year.perDay, snapshot.year])

  return (
    <WrapBlock kicker={T.wrap.rhythm.heat}>
      <div ref={ref} className={`overflow-x-auto pb-1 ${fade}`}>
        <div role="img" aria-label={fill(T.wrap.rhythm.heatAria, { n: plural(year.activeDays, T.wrap.plurals.activeDays, lang) })} className="flex gap-[3px] w-max">
          {weeks.map((week, w) => (
            <div key={w} aria-hidden="true" className="flex flex-col gap-[3px]">
              {week.map((cell, d) => (
                <span key={d} className={`block size-3.5 xl:size-4 uhd:size-6 rounded-cell ${cell ? LEVELS[heatLevel(cell.n)] : 'invisible'}`} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </WrapBlock>
  )
}
