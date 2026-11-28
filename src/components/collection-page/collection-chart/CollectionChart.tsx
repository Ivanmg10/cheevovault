'use client'

import type { ReactNode } from 'react'
import CollectionCard from '../collection-card/CollectionCard'
import SectionHead from '@/components/ui/SectionHead'
import { Skeleton } from '@/components/ui/Skeleton'
import { SectionFallback } from '@/components/ui/SectionFallback'

/** The room a chart's drawing keeps, so every card of a row has the same body whatever its line says. */
export const CHART_ROOM = 'flex-1 min-h-40 flex flex-col'

/**
 * The card every chart of the collection page sits in: its title, the big figure with what it is about, the drawing
 * (which takes the room the row gives it), the line that says what it tells and the note that says where the data
 * comes from and how many games have it. While its data is read it keeps its boxes (`loading`); a failed read offers
 * to ask again; with nothing to draw it says when it will show (`empty`).
 */
export default function CollectionChart({
  title,
  figure,
  sub,
  line,
  note,
  loading = false,
  calculating,
  error = false,
  onRetry = () => {},
  empty,
  className = '',
  children,
}: {
  title: string
  figure: ReactNode
  sub?: string
  line: string
  note: string
  loading?: boolean
  /** The data is being worked out in the background (not read): the boxes stay and this says so. */
  calculating?: string
  error?: boolean
  onRetry?: () => void
  /** Said in the drawing's place when there is nothing to draw. */
  empty?: string
  /** Layout only (a column span). */
  className?: string
  children: ReactNode
}) {
  return (
    <CollectionCard className={className}>
      <SectionHead title={title} size="lg" />
      <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-h-8" aria-busy={loading || calculating !== undefined || undefined}>
        {loading || calculating !== undefined ? (
          <Skeleton className="h-7 w-24" />
        ) : (
          <>
            <span className="font-display italic font-extrabold text-3xl leading-none pr-1 tabular-nums text-text-main">{figure}</span>
            {sub && <span className="text-xs text-text-secondary">{sub}</span>}
          </>
        )}
      </p>
      <SectionFallback error={error} onRefresh={onRetry}>
        <div className={CHART_ROOM}>
          {loading ? (
            <Skeleton radius="tile" className="flex-1" />
          ) : calculating !== undefined ? (
            <div role="status" className="relative flex-1 flex items-center justify-center">
              <Skeleton radius="tile" className="absolute inset-0" />
              <p className="relative text-center text-xs text-text-main px-6">{calculating}</p>
            </div>
          ) : empty ? (
            <p className="flex-1 flex items-center justify-center text-center text-xs text-text-secondary px-4">{empty}</p>
          ) : (
            children
          )}
        </div>
      </SectionFallback>
      <p className="text-[0.8125rem] leading-snug text-text-main">{line}</p>
      {!loading && <p className="text-[0.6875rem] leading-snug text-text-secondary">{note}</p>}
    </CollectionCard>
  )
}
