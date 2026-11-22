'use client'

import Figure from '@/components/ui/Figure'
import { useLanguage } from '@/context/LanguageContext'
import { decimal } from '@/utils/utils'
import type { WrapRaBlock } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'

/** "Points and RetroRatio": the year's hardcore points, the true points they weigh and the ratio between them (RA's own measure of how hard what you earned was). */
export default function WrapRaRatio({ ra }: { ra: WrapRaBlock }) {
  const { T, lang } = useLanguage()
  if (!(ra.points > 0) || ra.retroRatio === null) return null

  return (
    <WrapBlock source="ra" kicker={T.wrap.platforms.ratio} title={`${T.wrap.platforms.ratioRetro} ${decimal(ra.retroRatio, lang, 2)}`}>
      <dl className="enter-rows grid grid-cols-2 gap-x-8 gap-y-4">
        <Figure look="display" term label={T.wrap.platforms.ratioPoints} value={ra.points} />
        <Figure look="display" term label={T.wrap.platforms.ratioTrue} value={Math.round(ra.truePoints)} tone="accent" />
      </dl>
      <p className="text-[0.8125rem] text-text-secondary">{T.wrap.platforms.ratioNote}</p>
    </WrapBlock>
  )
}
