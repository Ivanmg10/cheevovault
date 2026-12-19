'use client'

import type { ReactNode } from 'react'
import { SHOWCASE_MAX, showcaseKey, type ShowcaseItem } from '@/utils/showcase'
import { Skeleton } from '@/components/ui/Skeleton'
import ShowcaseTile from '../ShowcaseTile'
import { SHELF, SLOT } from '../showcaseLayout'

export function ShowcaseShelfSkeleton() {
  return (
    <div aria-busy="true" className={SHELF}>
      {Array.from({ length: SHOWCASE_MAX }, (_, i) => (
        <Skeleton key={i} radius="tile" className={SLOT} />
      ))}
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
  const renderSlot: RenderSlot = (item, handle, onRemove, showControls) => (
    <ShowcaseTile item={item} subject={subject} handle={handle} onRemove={onRemove} showControls={showControls} />
  )

  if (children) return <div className={SHELF}>{children(renderSlot)}</div>

  return (
    <ul className={`${SHELF} enter-cards`}>
      {[...items].sort((a, b) => a.position - b.position).map((item) => (
        <li key={showcaseKey(item)} className={SLOT}>{renderSlot(item)}</li>
      ))}
    </ul>
  )
}
