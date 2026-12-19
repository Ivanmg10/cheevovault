'use client'

import { useState, type ReactNode } from 'react'
import { useScrollFade } from '@/hooks/useScrollFade'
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

type RenderSlot = (item: ShowcaseItem, handle?: ReactNode, onRemove?: () => void, showControls?: boolean) => ReactNode

export default function ShowcaseShelf({
  items,
  subject,
  children,
}: {
  items: ShowcaseItem[]
  subject?: string | null
  children?: (renderSlot: RenderSlot) => ReactNode
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const { ref, fade } = useScrollFade()
  const selected = items.find((item) => item.id === selectedId) ?? items[0]

  const renderSlot: RenderSlot = (item, handle, onRemove, showControls) => (
    <ShowcaseTile item={item} selected={item.id === selected?.id} onSelect={() => setSelectedId(item.id)} handle={handle} showControls={showControls} onRemove={onRemove} />
  )

  return (
    <div className="flex flex-col gap-3 min-w-0">
      <div ref={ref} className={`${SHELF} ${fade}`}>
        {children ? children(renderSlot) : (
          <ul className="contents enter-cards">
            {items.map((item) => <li key={showcaseKey(item)}>{renderSlot(item)}</li>)}
          </ul>
        )}
      </div>
      {selected && <ShowcaseDetail item={selected} subject={subject} />}
    </div>
  )
}
