'use client'

import { useState } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import type { AchievementView } from '@/types/achievementTable'
import { useLocationHash } from '@/hooks/useLocationHash'
import { useWhenChanged } from '@/hooks/useWhenChanged'
import AccordionItem from '@/components/ui/Accordion'
import CountHead from '@/components/count-head/CountHead'
import MissablePanelRow from './missable-panel-row/MissablePanelRow'

export const MISSABLES_ID = 'missables'

export default function MissablePanel<T>({ views, unoptimized }: { views: AchievementView<T>[]; unoptimized: boolean }) {
  const { T } = useLanguage()
  const [open, setOpen] = useState(false)
  const hash = useLocationHash()

  useWhenChanged([hash], () => {
    if (hash === `#${MISSABLES_ID}`) setOpen(true)
  })

  if (views.length === 0) return null

  function onOpenChange(next: boolean) {
    setOpen(next)
    // Let the hero chip reopen the panel after a manual close.
    if (!next && window.location.hash === `#${MISSABLES_ID}`) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }

  return (
    <AccordionItem
      id={MISSABLES_ID}
      tone="danger"
      open={open}
      onOpenChange={onOpenChange}
      className="scroll-mt-24"
      title={<CountHead as="span" label={T.gameInfoTable.missablesHead} count={views.length} tone="danger" />}
    >
      <ul className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(21.25rem,1fr))]">
        {views.map((v) => (
          <MissablePanelRow key={v.entry.row.id} v={v} unoptimized={unoptimized} />
        ))}
      </ul>
    </AccordionItem>
  )
}
