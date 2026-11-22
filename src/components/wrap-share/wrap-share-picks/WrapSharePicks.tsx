'use client'

import Checkbox from '@/components/ui/Checkbox'
import { useLanguage } from '@/context/LanguageContext'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { blocksOf, MAX_BLOCKS, type SharePick } from '@/utils/wrapShare'

const PLATFORM_PICKS: Partial<Record<SharePick, keyof typeof PLATFORM_NAME>> = { ra: 'ra', psn: 'psn', steam: 'steam' }

/**
 * What the image carries, one tick each. A fifth block cannot be ticked (the image holds four) and the last tick stays, so the
 * boxes always say what the preview shows. The hint under a label says what the pick adds.
 */
export default function WrapSharePicks({ available, picks, onToggle }: { available: readonly SharePick[]; picks: readonly SharePick[]; onToggle: (pick: SharePick, on: boolean) => void }) {
  const { T } = useLanguage()
  const full = blocksOf(picks).length >= MAX_BLOCKS
  const hints: Partial<Record<SharePick, string>> = T.wrap.share.hints

  return (
    <fieldset className="flex flex-col gap-2.5 min-w-0">
      <legend className="float-left mb-2 text-sm font-bold">{T.wrap.share.legend}</legend>
      {available.map((pick) => {
        const on = picks.includes(pick)
        const platform = PLATFORM_PICKS[pick]
        return (
          <Checkbox key={pick} checked={on} onChange={(next) => onToggle(pick, next)} disabled={on ? picks.length === 1 : pick !== 'name' && full} className="min-h-9">
            <span className="block text-sm">{platform ? PLATFORM_NAME[platform] : T.wrap.share.picks[pick as keyof typeof T.wrap.share.picks]}</span>
            {hints[pick] && <span className="block text-xs text-text-secondary">{hints[pick]}</span>}
          </Checkbox>
        )
      })}
      <p className="text-xs text-text-secondary pt-1">{T.wrap.share.limit}</p>
    </fieldset>
  )
}
