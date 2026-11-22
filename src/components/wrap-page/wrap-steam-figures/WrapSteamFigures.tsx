'use client'

import Figure from '@/components/ui/Figure'
import { useLanguage } from '@/context/LanguageContext'
import { formatRarity } from '@/utils/steamFeed'
import type { WrapSteamBlock } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'

/** Steam in numbers: the average share of players that have the achievements of the year (over those Steam gives a share for) and the games made perfect. */
export default function WrapSteamFigures({ steam }: { steam: WrapSteamBlock }) {
  const { T, lang } = useLanguage()
  if (steam.avgRarity === null && steam.perfect <= 0) return null

  return (
    <WrapBlock source="steam" kicker={T.wrap.platforms.steamNumbers}>
      <dl className="enter-rows grid grid-cols-2 gap-x-8 gap-y-4">
        {steam.avgRarity !== null && <Figure look="display" term label={T.wrap.platforms.avgRarity} value={`${formatRarity(steam.avgRarity, lang)} %`} sub={T.wrap.platforms.avgRaritySub} />}
        {steam.perfect > 0 && <Figure look="display" term label={T.wrap.platforms.perfect} value={steam.perfect} tone="accent" />}
      </dl>
    </WrapBlock>
  )
}
