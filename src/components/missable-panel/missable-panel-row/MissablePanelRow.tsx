'use client'

import Image from 'next/image'
import { useLanguage } from '@/context/LanguageContext'
import type { AchievementView } from '@/types/achievementTable'
import { useOverflowTip } from '@/hooks/useOverflowTip'
import CursorTooltip from '@/components/ui/CursorTooltip'
import ListRow from '@/components/ui/ListRow'
import MissableCorner from '@/components/missable-corner/MissableCorner'

/** One missable as a card of one-line texts; when one is cut, hovering or focusing it shows them whole. */
export default function MissablePanelRow<T>({ v, unoptimized }: { v: AchievementView<T>; unoptimized: boolean }) {
  const { T, lang } = useLanguage()
  const { tip, handlers } = useOverflowTip()
  return (
    <li>
      <ListRow
        look="card"
        {...handlers}
        onClick={v.onOpen}
        media={
          <span className="relative block w-12 h-12 rounded-box overflow-hidden ring-2 ring-danger">
            {v.iconUrl && <Image src={v.iconUrl} width={48} height={48} unoptimized={unoptimized} className="w-12 h-12 object-cover grayscale opacity-40" alt="" />}
            <MissableCorner />
          </span>
        }
        title={<span className="text-text-main">{v.title}</span>}
        sub={v.entry.row.description}
        trailing={v.entry.row.points != null && (
          <span className="text-[0.8125rem] font-bold tabular-nums text-text-secondary">
            {v.entry.row.points.toLocaleString(lang)} {T.libraryDetail.pointsShort}
          </span>
        )}
      />
      {tip && (
        <CursorTooltip {...tip}>
          <p className="font-bold text-text-main">{v.title}</p>
          <p className="text-[0.8125rem] text-text-secondary">{v.entry.row.description}</p>
        </CursorTooltip>
      )}
    </li>
  )
}
