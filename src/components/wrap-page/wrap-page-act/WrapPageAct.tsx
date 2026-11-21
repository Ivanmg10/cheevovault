'use client'

import { useId, type ReactNode } from 'react'
import EnterOnView from '@/components/ui/EnterOnView'
import Kicker from '@/components/ui/Kicker'
import { useLanguage } from '@/context/LanguageContext'
import { fill } from '@/utils/wrapText'
import { WRAP_ACT_TITLE } from '../wrapStyles'

/**
 * One act of the page ("Act 2, Your games"): its head and a grid of its blocks, each entering as it is scrolled to.
 * The cards of a row are one height; a wide block takes the whole row.
 */
export default function WrapPageAct({ n, name, children }: { n: number; name: string; children: ReactNode }) {
  const { T } = useLanguage()
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-5">
      <EnterOnView className="flex flex-col gap-1">
        <Kicker tone="accent" size="md">{fill(T.wrap.act, { n })}</Kicker>
        <h2 id={id} className={WRAP_ACT_TITLE}>{name}</h2>
      </EnterOnView>
      <EnterOnView entrance="enter-cards" className="grid grid-cols-1 xl:grid-cols-2 gap-3.5 uhd:gap-6 items-stretch">
        {children}
      </EnterOnView>
    </section>
  )
}
