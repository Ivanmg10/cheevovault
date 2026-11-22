'use client'

import Figure from '@/components/ui/Figure'
import Kicker from '@/components/ui/Kicker'
import { CountUp } from '@/components/ui/CountUp'
import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import type { WrapCompletionKind } from '@/types/wrap'
import type { WrapView } from '@/utils/wrapView'

const KINDS: WrapCompletionKind[] = ['platinum', 'mastery', 'completion', 'perfect']

/**
 * The story's "Fully finished": the count big in the middle and what finished them (platinums, masteries…), over the
 * year's covers going by (`WrapStoryReel`, drawn by the story behind the stage). The list with its days is the page's.
 */
export default function WrapStoryFinished({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const { finished } = view
  const byKind = KINDS.map((kind) => ({ kind, n: finished.filter((g) => g.kind === kind).length })).filter((k) => k.n > 0)

  return (
    <section aria-labelledby="wrap-story-finished" className="relative flex flex-col items-center text-center gap-6">
      <Kicker tone="accent" size="md">{T.wrap.games.finished}</Kicker>
      <h2 id="wrap-story-finished" className="font-display italic font-extrabold leading-[0.85] flex flex-wrap items-baseline justify-center gap-x-4">
        <span className="text-[clamp(6rem,16vw,15rem)] short:text-[6rem] pr-2"><CountUp value={finished.length} locale={lang} /></span>
        <span className="text-[clamp(2rem,4.5vw,4.5rem)] short:text-[2rem]">{plural(finished.length, T.wrap.plurals.games100, lang)}</span>
      </h2>
      <div className="flex flex-wrap justify-center gap-x-10 gap-y-4">
        {byKind.map(({ kind, n }) => <Figure key={kind} label={T.wrap.games.kinds[kind]} value={n} className="items-center" />)}
      </div>
    </section>
  )
}
