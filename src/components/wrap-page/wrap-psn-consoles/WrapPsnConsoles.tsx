'use client'

import DataBar from '@/components/ui/DataBar'
import { useLanguage } from '@/context/LanguageContext'
import { fill } from '@/utils/wrapText'
import type { WrapPsnBlock } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'

/** "PS4 or PS5": the year's trophies on each console as two upright bars, the bigger one in the accent and named in the title. */
export default function WrapPsnConsoles({ psn, wide = false }: { psn: WrapPsnBlock; wide?: boolean }) {
  const { T, lang } = useLanguage()
  const rows = [
    { name: 'PS4', n: psn.ps4.unlocks },
    { name: 'PS5', n: psn.ps5.unlocks },
  ]
  const max = Math.max(...rows.map((r) => r.n))
  if (max <= 0) return null
  const top = rows.find((r) => r.n === max)!

  return (
    <WrapBlock source="psn" kicker={T.wrap.platforms.console} wide={wide} title={fill(T.wrap.platforms.moreOn, { console: top.name })}>
      <ul className="enter-rows flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.name} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-4">
            <span className="font-bold">{r.name}</span>
            <DataBar share={r.n / max} track tone={r.n === max ? 'accent' : 'muted'} grow className="h-3.5" />
            <span className="font-bold tabular-nums">{r.n.toLocaleString(lang)}</span>
          </li>
        ))}
      </ul>
    </WrapBlock>
  )
}
