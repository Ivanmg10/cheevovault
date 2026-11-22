'use client'

import Button from '@/components/ui/Button'
import { useLanguage } from '@/context/LanguageContext'

/**
 * The story's top: the name, a segment per screen filled in the year's gradient as far as the player has got (decorative: the
 * position is announced in words), and "Skip", always there, which leaves the story for the page.
 */
export default function WrapStoryHeader({ index, total, onSkip }: { index: number; total: number; onSkip: () => void }) {
  const { T } = useLanguage()
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 px-3 py-2 sm:px-6 sm:py-3 short:py-1.5">
      <span className="shrink-0 text-[0.8125rem] font-bold text-accent">CheevoVault</span>
      <ol aria-hidden="true" className="flex flex-1 min-w-0 gap-1">
        {Array.from({ length: total }, (_, i) => (
          <li key={i} className={`h-[0.1875rem] flex-1 min-w-0 rounded-(--bar-radius) ${i <= index ? 'bg-wrap-gradient' : 'bg-ink/20'}`} />
        ))}
      </ol>
      <Button variant="quiet" size="sm" onClick={onSkip}>
        {T.wrap.story.skip}
      </Button>
    </header>
  )
}
