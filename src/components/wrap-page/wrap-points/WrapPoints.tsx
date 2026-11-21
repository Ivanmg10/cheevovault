'use client'

import Figure from '@/components/ui/Figure'
import { CountUp } from '@/components/ui/CountUp'
import { useLanguage } from '@/context/LanguageContext'
import { PLATFORM_NAME } from '@/utils/gameRef'
import type { GameSource } from '@/types/game'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'

/**
 * "Vault Points of the year": the points the year earned, and what each platform gave. Only what the rankings count (a PlayStation
 * counts once verified), so a player with no points yet has no block.
 */
export default function WrapPoints({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const { points } = view.snapshot
  if (!(points.total > 0)) return null
  const bySource = (Object.entries(points.bySource) as [GameSource, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])

  return (
    <WrapBlock kicker={T.wrap.place.pointsKicker} size="big" title={<CountUp value={points.total} locale={lang} />}>
      {bySource.length > 1 && (
        <dl className="enter-rows grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 max-w-3xl">
          {bySource.map(([source, n]) => (
            <Figure key={source} look="display" term label={PLATFORM_NAME[source]} value={n} />
          ))}
        </dl>
      )}
      {view.snapshot.platforms.includes('psn') && <p className="text-[0.8125rem] text-text-secondary">{T.wrap.place.pointsNote}</p>}
    </WrapBlock>
  )
}
