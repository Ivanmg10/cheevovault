'use client'

import DataBar from '@/components/ui/DataBar'
import { useLanguage } from '@/context/LanguageContext'
import { fill } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import { WRAP_LINE } from '../wrapStyles'

const time = (hour: number) => `${String(hour).padStart(2, '0')}:00`

/** "When you play": the year's unlocks by hour of the day, in the player's own clock, the busiest hour in the accent and named in the title. */
export default function WrapHours({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const { hours, peakHour } = view.year
  if (peakHour === null) return null
  const max = Math.max(...hours, 1)

  return (
    <WrapBlock kicker={T.wrap.rhythm.when} title={fill(T.wrap.rhythm.peak, { time: time(peakHour) })}>
      <div role="img" aria-label={fill(T.wrap.rhythm.hoursAria, { time: time(peakHour) })} className="flex flex-col gap-1.5 max-w-5xl">
        <div aria-hidden="true" className="flex items-end gap-1 h-[clamp(5.5rem,12vh,10rem)]">
          {hours.map((n, h) => (
            <span key={h} className="flex-1 h-full flex items-end">
              <DataBar axis="y" share={n / max} tone={h === peakHour ? 'accent' : 'muted'} min={2} grow className="w-full" style={{ '--i': h } as React.CSSProperties} />
            </span>
          ))}
        </div>
        <div aria-hidden="true" className="flex gap-1 text-[0.625rem] text-text-secondary">
          {hours.map((_, h) => (
            <span key={h} className={`flex-1 text-center ${h === peakHour ? 'text-accent font-bold' : ''}`}>{h % 3 === 0 ? h : ''}</span>
          ))}
        </div>
      </div>
      <p className={WRAP_LINE}>{fill(T.wrap.rhythm.peakLine, { n: hours[peakHour].toLocaleString(lang) })}</p>
    </WrapBlock>
  )
}
