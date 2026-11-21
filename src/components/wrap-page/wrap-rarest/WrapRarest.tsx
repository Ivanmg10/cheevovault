'use client'

import DateText from '@/components/ui/DateText'
import Facts from '@/components/ui/Facts'
import { useLanguage } from '@/context/LanguageContext'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { formatRarity } from '@/utils/steamFeed'
import type { WrapView } from '@/utils/wrapView'
import WrapBadge from '../wrap-badge/WrapBadge'
import WrapBlock from '../wrap-block/WrapBlock'
import { WRAP_BIG, WRAP_LINE } from '../wrapStyles'

/**
 * "The rarest of your year": the achievement the fewest players have, its badge large and its rarity as the figure, then the
 * next ones as a short list (each platform's own rarity, so the list is of different platforms).
 */
export default function WrapRarest({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const [rarest, ...others] = view.snapshot.rarest
  if (!rarest) return null
  const stamp = (t: number) => new Date(t * 1000).toISOString()

  return (
    <WrapBlock kicker={T.wrap.rhythm.rarest}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <WrapBadge src={rarest.badge} source={rarest.source} className="size-[clamp(6rem,14vw,13rem)]" />
        <div className="flex flex-col gap-2 min-w-0 flex-1 basis-64">
          <p className="flex flex-wrap items-baseline gap-x-4">
            <span className={`${WRAP_BIG} text-wrap-ink`}>{formatRarity(rarest.rarity, lang)} %</span>
            <span className={WRAP_LINE}>{T.wrap.rhythm.ofPlayers}</span>
          </p>
          <p className="font-display italic font-extrabold leading-none pr-2 text-[clamp(1.5rem,3vw,3.25rem)]">{rarest.title}</p>
          <p className="text-sm text-text-secondary flex flex-wrap items-center">
            <Facts items={[rarest.gameTitle, PLATFORM_NAME[rarest.source], <DateText key="date" value={stamp(rarest.t)} />]} />
          </p>
        </div>
      </div>
      {others.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[0.8125rem] font-bold text-text-secondary">{T.wrap.rhythm.alsoRare}</p>
          <ul className="enter-rows flex flex-col gap-2 max-w-2xl">
            {others.map((r) => (
              <li key={`${r.source}:${r.gameId}:${r.title}`} className="flex items-center gap-3 rounded-tile bg-ink/5 p-2.5 min-w-0">
                <WrapBadge src={r.badge} source={r.source} className="size-12" />
                <span className="flex-1 min-w-0 flex flex-col">
                  <span className="line-clamp-2 text-[0.9375rem] font-bold leading-tight">{r.title}</span>
                  <span className="text-xs text-text-secondary truncate">{r.gameTitle}</span>
                </span>
                <span className="font-display italic font-extrabold text-2xl leading-none tabular-nums pr-1">{formatRarity(r.rarity, lang)} %</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </WrapBlock>
  )
}
