'use client'

import DataBar from '@/components/ui/DataBar'
import { useLanguage } from '@/context/LanguageContext'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { fill } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import { PLATFORM_TEXT, PLATFORM_VAR } from '../wrapStyles'

/** "Where": the year's achievements by platform, a bar each in the platform's own colour (a chart that compares platforms), the biggest named in the title. */
export default function WrapYearSplit({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const { year, platforms } = view
  const top = year.bySource[platforms[0]] ?? 1

  return (
    <WrapBlock kicker={T.wrap.year.where} title={fill(T.wrap.year.mostly, { platform: PLATFORM_NAME[platforms[0]] })}>
      <ul aria-label={T.wrap.year.where} className="enter-rows flex flex-col gap-3 max-w-4xl">
        {platforms.map((p) => {
          const n = year.bySource[p] ?? 0
          return (
            <li key={p} className="grid grid-cols-[minmax(5rem,10rem)_minmax(0,1fr)_auto] items-center gap-x-4 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-y-1.5">
              <span className={`font-bold ${PLATFORM_TEXT[p]}`}>{PLATFORM_NAME[p]}</span>
              <DataBar share={n / top} track color={PLATFORM_VAR[p]} grow className="h-3.5 max-sm:col-span-2 max-sm:row-start-2" />
              <span className="font-bold tabular-nums whitespace-nowrap max-sm:row-start-1 max-sm:col-start-2">
                {n.toLocaleString(lang)} / {Math.max(1, Math.round((n * 100) / Math.max(year.total, 1)))} %
              </span>
            </li>
          )
        })}
      </ul>
    </WrapBlock>
  )
}
