'use client'

import DataBar from '@/components/ui/DataBar'
import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import type { WrapRaBlock } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'

/** "Your consoles": the year's RA unlocks by console, the five biggest as upright bars, the count and the top one in the title. */
export default function WrapRaConsoles({ ra }: { ra: WrapRaBlock }) {
  const { T, lang } = useLanguage()
  const consoles = [...ra.consoles].sort((a, b) => b.unlocks - a.unlocks)
  if (!consoles.length) return null
  const top = consoles[0].unlocks || 1

  return (
    <WrapBlock source="ra" kicker={T.wrap.platforms.consoles} title={fill(T.wrap.platforms.consolesTitle, { consoles: plural(consoles.length, T.wrap.plurals.consoles, lang), name: consoles[0].name })}>
      <ul aria-label={T.wrap.platforms.consoles} className="enter-rows flex flex-col gap-3 max-w-4xl">
        {consoles.slice(0, 5).map((c, i) => (
          <li key={c.name} className="grid grid-cols-[minmax(6rem,12rem)_minmax(0,1fr)_auto] items-center gap-x-4 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-y-1.5">
            <span className="font-bold truncate">{c.name}</span>
            <DataBar share={c.unlocks / top} track tone={i === 0 ? 'accent' : 'muted'} grow className="h-3.5 max-sm:col-span-2 max-sm:row-start-2" />
            <span className="font-bold tabular-nums max-sm:row-start-1 max-sm:col-start-2">{c.unlocks.toLocaleString(lang)}</span>
          </li>
        ))}
      </ul>
    </WrapBlock>
  )
}
