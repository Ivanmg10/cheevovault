'use client'

import DateText from '@/components/ui/DateText'
import Facts from '@/components/ui/Facts'
import { useLanguage } from '@/context/LanguageContext'
import { formatRarity } from '@/utils/steamFeed'
import { fill } from '@/utils/wrapText'
import type { WrapRare } from '@/types/wrap'
import WrapBadge from '../wrap-badge/WrapBadge'
import WrapBlock from '../wrap-block/WrapBlock'

/** A platform's rarest achievements of the year ("Rarity"): the rarest named in the title, then each with its badge, game, day and the share of players that have it. */
export default function WrapRareList({ source, rarest }: { source: WrapRare['source']; rarest: WrapRare[] }) {
  const { T, lang } = useLanguage()
  if (!rarest.length) return null

  return (
    <WrapBlock source={source} kicker={T.wrap.platforms.rarity} title={fill(T.wrap.platforms.rarityTitle, { pct: formatRarity(rarest[0].rarity, lang) })}>
      <ul className="enter-rows grid gap-2 xl:grid-cols-2">
        {rarest.map((r) => (
          <li key={`${r.gameId}:${r.title}`} className="flex items-center gap-3 rounded-tile bg-ink/5 p-2.5 min-w-0">
            <WrapBadge src={r.badge} source={r.source} className="size-12 sm:size-14" />
            <span className="flex-1 min-w-0 flex flex-col">
              <span className="line-clamp-2 text-[0.9375rem] font-bold leading-tight">{r.title}</span>
              <span className="text-xs text-text-secondary flex flex-wrap items-center">
                <Facts items={[r.gameTitle, <DateText key="date" value={new Date(r.t * 1000).toISOString()} />]} />
              </span>
            </span>
            <span className="font-display italic font-extrabold text-2xl leading-none tabular-nums pr-1">{formatRarity(r.rarity, lang)} %</span>
          </li>
        ))}
      </ul>
    </WrapBlock>
  )
}
