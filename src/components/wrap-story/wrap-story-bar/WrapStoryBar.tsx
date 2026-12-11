'use client'

import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import IconButton from '@/components/ui/IconButton'
import { TabMark, tabClass } from '@/components/ui/Tabs'
import { useLanguage } from '@/context/LanguageContext'
import { fill } from '@/utils/wrapText'
import type { WrapActId } from '@/utils/wrapStory'

export type WrapStoryBarAct = { act: WrapActId; first: number }

/**
 * The story's floating bar, in the welcome's language: the acts as pills (the one you are in marked and `aria-current`, so it is not
 * colour alone), each jumping to its first screen, between "previous" and "next". On a phone it folds into the act's name and the
 * place among the screens. The curtain passes over it when an act changes.
 */
export default function WrapStoryBar({
  acts,
  current,
  index,
  total,
  onGo,
  onPrev,
  onNext,
}: {
  acts: WrapStoryBarAct[]
  current: WrapActId
  index: number
  total: number
  onGo: (first: number) => void
  onPrev: () => void
  onNext: () => void
}) {
  const { T } = useLanguage()
  return (
    <nav
      aria-label={T.wrap.story.acts}
      className="absolute bottom-3 short:bottom-1.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1.5 short:p-1 rounded-card bg-bg-card/80 backdrop-blur-xl backdrop-saturate-150 ring-1 ring-ink/[0.07] shadow-lg shadow-black/20 max-w-[calc(100%-1.5rem)]"
    >
      <IconButton size="lg" aria-label={T.wrap.story.prev} onClick={onPrev} disabled={index === 0}>
        <IconChevronLeft size={20} aria-hidden="true" />
      </IconButton>
      <ul className="hidden sm:flex items-center gap-0.5">
        {acts.map(({ act, first }) => {
          const on = act === current
          return (
            <li key={act}>
              <button type="button" aria-current={on ? 'step' : undefined} onClick={() => onGo(first)} className={tabClass(on, 'min-h-9 px-3 text-[0.8125rem] rounded-chip')}>
                <TabMark on={on} />
                {T.wrap.acts[act]}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="sm:hidden flex items-baseline gap-2 px-2 text-sm font-bold whitespace-nowrap">
        <span>{T.wrap.acts[current]}</span>
        <span className="font-semibold text-text-secondary tabular-nums">{fill(T.wrap.story.position, { n: index + 1, total })}</span>
      </p>
      <IconButton size="lg" aria-label={T.wrap.story.next} onClick={onNext} disabled={index >= total - 1}>
        <IconChevronRight size={20} aria-hidden="true" />
      </IconButton>
    </nav>
  )
}
