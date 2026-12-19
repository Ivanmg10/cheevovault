'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { IconPlus, IconReplace } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import { useOwnShowcase } from '@/context/ShowcaseContext'
import { showcaseKey } from '@/utils/showcase'
import ShowcaseShelf, { ShowcaseShelfSkeleton } from '@/components/showcase-tile/showcase-shelf/ShowcaseShelf'
import IconButton from '@/components/ui/IconButton'
import Button from '@/components/ui/Button'
import { GROW, SLOT, SQUARE } from '@/components/showcase-tile/showcaseLayout'
import { SectionFallback } from '@/components/ui/SectionFallback'
import LazyWhenOpened from '@/components/lazy-when-opened/LazyWhenOpened'
import MainPagePinnedSectionSortable from '../main-page-pinned-section-sortable/MainPagePinnedSectionSortable'

// Downloaded the first time it is opened, not with the page.
const ShowcasePickerModal = dynamic(() => import('@/components/showcase-picker-modal/ShowcasePickerModal'), { loading: () => null })

/**
 * The achievement showcase, at the top of the Pinned section: up to five
 * earned achievements the user shows off on their profile and to whoever
 * follows them. Drag a tile's grip to reorder it, its cross to take it out;
 * an empty slot opens the picker at that place.
 */
export default function MainPagePinnedSectionShowcase() {
  const { T, lang } = useLanguage()
  const showcase = useOwnShowcase()
  const [editing, setEditing] = useState(false)
  const [picker, setPicker] = useState<{ initialSlot?: number } | null>(null)
  if (!showcase) return null
  const { items, isLoading, error, retry, remove, slots, arrange } = showcase
  const cells = slots.map((item, slot) => ({ slot, item }))

  return (
    <section aria-labelledby="showcase-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div className="flex flex-col gap-0.5">
          <h3 id="showcase-title" className="text-xl font-bold">{T.showcase.title}</h3>
          <p className="text-xs text-text-secondary">{T.showcase.hint}</p>
        </div>
        {!isLoading && !error && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-text-secondary tabular-nums">{T.showcase.count.replace('{n}', items.length.toLocaleString(lang))}</span>
            {slots.every(Boolean) && (
              <IconButton aria-label={T.showcase.pickerTitle} title={T.showcase.pickerTitle} onClick={() => setPicker({})}>
                <IconReplace size={18} aria-hidden="true" />
              </IconButton>
            )}
            <Button variant="secondary" size="sm" className="pointer-fine:hidden" aria-pressed={editing} onClick={() => setEditing(!editing)}>
              {editing ? T.cards.done : T.showcase.edit}
            </Button>
          </div>
        )}
      </div>

      {isLoading ? (
        <ShowcaseShelfSkeleton />
      ) : error ? (
        <SectionFallback error onRefresh={retry}>
          <p className="text-sm text-center py-6">{T.showcase.loadError}</p>
        </SectionFallback>
      ) : (
        <ShowcaseShelf items={items}>
          {(renderSlot) => (
            <MainPagePinnedSectionSortable
              items={cells}
              idOf={({ item, slot }) => item ? showcaseKey(item) : 'empty-' + slot}
              labelOf={({ item }) => item?.title ?? T.showcase.addSlot}
              onReorder={(next) => arrange(next.map((cell) => cell.item))}
              className="contents"
              renderItem={({ item, slot }, handle, index, isDragging) => item ? (
                renderSlot(item, handle, () => remove(item), editing || isDragging)
              ) : (
                <button
                  type="button"
                  onClick={() => setPicker({ initialSlot: slot })}
                  className={`${SLOT} mx-auto group text-sm text-text-secondary hover:text-accent rounded-tile focus-ring`}
                >
                  <span className={`${SQUARE} ${GROW} group-focus-within:scale-105 border-2 border-dashed border-ink/15 group-hover:border-accent/50`}>
                    <IconPlus size={28} aria-hidden="true" />
                  </span>
                  {T.showcase.addSlot}
                </button>
              )}
            />
          )}
        </ShowcaseShelf>
      )}

      <LazyWhenOpened open={!!picker}>
        <ShowcasePickerModal isOpen={!!picker} initialSlot={picker?.initialSlot} onClose={() => setPicker(null)} />
      </LazyWhenOpened>
    </section>
  )
}
