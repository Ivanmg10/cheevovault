'use client'

import { useState, type ReactNode } from 'react'
import { useScrollFade } from '@/hooks/useScrollFade'
import { useWhenChanged } from '@/hooks/useWhenChanged'
import { SHOWCASE_MAX, showcaseKey, type ShowcaseItem } from '@/utils/showcase'
import { Skeleton } from '@/components/ui/Skeleton'
import ShowcaseTile from '../ShowcaseTile'
import ShowcaseDetail from '../showcase-detail/ShowcaseDetail'
import { SHELF, SLOT, SQUARE } from '../showcaseLayout'

export function ShowcaseShelfSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <div className={SHELF}>
        {Array.from({ length: SHOWCASE_MAX }, (_, i) => (
          <div key={i} className={SLOT}>
            <Skeleton radius="tile" className={SQUARE} />
            <Skeleton className="h-5 w-2/3" />
          </div>
        ))}
      </div>
      <Skeleton className="min-h-11 w-full" />
    </div>
  )
}

type RenderSlot = (index: number, handle?: ReactNode, onRemove?: () => void, showControls?: boolean) => ReactNode

export default function ShowcaseShelf({
  items,
  subject,
  children,
}: {
  items: ShowcaseItem[]
  subject?: string | null
  children?: (renderSlot: RenderSlot) => ReactNode
}) {
  const [selected, setSelected] = useState(0)
  const { ref, fade } = useScrollFade()
  // A removed item can leave the pick past the end: it moves to the last one, and stays there.
  useWhenChanged([items.length], () => setSelected((s) => Math.min(s, Math.max(0, items.length - 1))))
  const index = Math.min(selected, Math.max(0, items.length - 1))

  const renderSlot: RenderSlot = (i, handle, onRemove, showControls) => (
    <ShowcaseTile item={items[i]} selected={i === index} onSelect={() => setSelected(i)} handle={handle} showControls={showControls} onRemove={onRemove} />
  )

  return (
    <div className="flex flex-col gap-3 min-w-0">
      <div ref={ref} className={`${SHELF} ${fade}`}>
        {children ? children(renderSlot) : (
          <ul className="contents enter-cards">
            {items.map((item, i) => <li key={showcaseKey(item)}>{renderSlot(i)}</li>)}
          </ul>
        )}
      </div>
      {items[index] && <ShowcaseDetail item={items[index]} subject={subject} />}
    </div>
  )
}
