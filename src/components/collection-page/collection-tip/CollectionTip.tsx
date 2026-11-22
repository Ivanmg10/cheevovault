import type { ReactNode } from 'react'

/**
 * What a chart's tooltip says, in the growth line's own look: a bold title, a line under it (the count, the figure) and
 * whatever the chart adds (a platform, the games). Wraps long titles whole; never cuts one.
 */
export default function CollectionTip({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 text-xs">
      <span className="text-sm font-bold text-text-main break-words">{title}</span>
      {lead && <span className="text-text-secondary">{lead}</span>}
      {children}
    </div>
  )
}
