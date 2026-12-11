'use client'

import { useLanguage } from '@/context/LanguageContext'
import { fillNodes } from '@/utils/wrapText'
import type { WrapFigure } from '@/types/wrap'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import { WRAP_TITLE } from '../wrapStyles'

/**
 * "Compared with CheevoVault": the first comparison the snapshot has, big, with its share in the year's ink, then the others as
 * lines. They were worked out ahead in UTC over every player and only where enough players have the figure; nobody is named.
 */
export default function WrapPlace({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const [lead, ...rest] = view.comparisons
  if (!lead) return null
  const sentence = (figure: WrapFigure, percent: number) =>
    fillNodes(T.wrap.place.cmp[figure], { pct: <span className="text-wrap-ink">{Math.floor(percent).toLocaleString(lang)} %</span> })

  return (
    <WrapBlock kicker={T.wrap.place.kicker}>
      <h3 className={`${WRAP_TITLE} text-[clamp(2rem,4.6vw,5rem)] max-w-6xl`}>{sentence(lead[0], lead[1].percent)}</h3>
      {rest.length > 0 && (
        <ul className="enter-rows flex flex-col gap-1 font-display italic font-extrabold leading-tight pr-2 text-[clamp(1.25rem,2.2vw,2.5rem)]">
          {rest.map(([figure, c]) => (
            <li key={figure}>{sentence(figure, c.percent)}</li>
          ))}
        </ul>
      )}
      <p className="text-[0.8125rem] text-text-secondary max-w-2xl">{T.wrap.place.note}</p>
    </WrapBlock>
  )
}
