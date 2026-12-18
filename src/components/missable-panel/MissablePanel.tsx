'use client'

import { useState } from 'react'
import Image from 'next/image'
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
      title={
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <CountHead as="span" label={T.gameInfoTable.missablesHead} count={views.length} tone="danger" />
          {!open && (
            <span aria-hidden="true" className="flex flex-wrap gap-1 sm:gap-1.5">
              {views.map((v) => v.iconUrl && (
                <span key={v.entry.row.id} className="size-6 sm:size-7 rounded-box overflow-hidden ring-2 ring-danger">
                  <Image src={v.iconUrl} width={28} height={28} unoptimized={unoptimized} className="size-6 sm:size-7 grayscale opacity-55 object-cover" alt="" />
                </span>
              ))}
            </span>
          )}
        </span>
      }
    >
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(21.25rem,1fr))]">
        {views.map((v) => (
          <MissablePanelRow key={v.entry.row.id} v={v} unoptimized={unoptimized} />
        ))}
      </ul>
    </AccordionItem>
  )
}
