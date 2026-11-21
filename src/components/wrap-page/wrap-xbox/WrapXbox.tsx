'use client'

import Figure from '@/components/ui/Figure'
import { useLanguage } from '@/context/LanguageContext'
import type { WrapXboxBlock } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'

/** Xbox, only in the snapshot of an admin's own wrap while Xbox is admin-only: its year in two figures. */
export default function WrapXbox({ xbox }: { xbox: WrapXboxBlock }) {
  const { T } = useLanguage()
  return (
    <WrapBlock source="xbox" kicker={T.wrap.platforms.xboxTitle}>
      <dl className="grid grid-cols-2 gap-x-6 max-w-xl">
        <Figure look="display" term label={T.wrap.year.earned} value={xbox.unlocks} />
        <Figure look="display" term label={T.wrap.year.gamesPlayed} value={xbox.games} />
      </dl>
    </WrapBlock>
  )
}
