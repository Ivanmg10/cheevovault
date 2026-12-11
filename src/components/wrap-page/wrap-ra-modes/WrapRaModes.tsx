'use client'

import DataBar from '@/components/ui/DataBar'
import { useLanguage } from '@/context/LanguageContext'
import { fill } from '@/utils/wrapText'
import type { WrapRaBlock } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'

/** "Hardcore or softcore": the year's RA unlocks in each mode, upright bars in the two modes' own colours, the share in hardcore as the title. */
export default function WrapRaModes({ ra, wide = false }: { ra: WrapRaBlock; wide?: boolean }) {
  const { T, lang } = useLanguage()
  const total = ra.hardcore + ra.softcore
  if (total <= 0) return null
  const pct = Math.round((ra.hardcore * 100) / total)
  const rows = [
    { name: T.achievement.hardcore, n: ra.hardcore, color: 'rgb(var(--hardcore))' },
    { name: T.achievement.softcore, n: ra.softcore, color: 'rgb(var(--softcore))' },
  ]

  return (
    <WrapBlock source="ra" kicker={T.wrap.platforms.modes} wide={wide} title={ra.softcore > 0 ? fill(T.wrap.platforms.hardcorePct, { pct }) : T.wrap.platforms.allHardcore}>
      <ul aria-label={fill(T.wrap.platforms.modesAria, { hardcore: ra.hardcore.toLocaleString(lang), softcore: ra.softcore.toLocaleString(lang) })} className="enter-rows flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.name} className="grid grid-cols-[minmax(5rem,8rem)_minmax(0,1fr)_auto] items-center gap-x-4">
            <span className="font-bold">{row.name}</span>
            <DataBar share={row.n / total} track color={row.color} grow className="h-3.5" />
            <span className="font-bold tabular-nums">{row.n.toLocaleString(lang)}</span>
          </li>
        ))}
      </ul>
    </WrapBlock>
  )
}
