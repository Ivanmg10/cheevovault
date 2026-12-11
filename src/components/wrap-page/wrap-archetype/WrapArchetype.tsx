'use client'

import { useLanguage } from '@/context/LanguageContext'
import type { WrapView } from '@/utils/wrapView'
import WrapBlock from '../wrap-block/WrapBlock'
import { WRAP_LINE } from '../wrapStyles'

/** "Your style": the label the year's numbers earned (a short closed list, the first rule that holds), with a line on why. Chosen in the browser, as the night rule depends on the player's own clock. */
export default function WrapArchetype({ view }: { view: WrapView }) {
  const { T } = useLanguage()
  return (
    <WrapBlock kicker={T.wrap.archetype.kicker} title={T.wrap.archetype.names[view.archetype]}>
      <span aria-hidden="true" className="block h-1.5 w-24 rounded-(--bar-radius) bg-wrap-gradient" />
      <p className={`${WRAP_LINE} max-w-3xl`}>{T.wrap.archetype.lines[view.archetype]}</p>
    </WrapBlock>
  )
}
