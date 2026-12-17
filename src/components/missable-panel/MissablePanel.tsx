'use client'

import Image from 'next/image'
import { useLanguage } from '@/context/LanguageContext'
import type { AchievementView } from '@/types/achievementTable'
import CountHead from '@/components/count-head/CountHead'
import MissableCorner from '@/components/missable-corner/MissableCorner'
import ListRow from '@/components/ui/ListRow'

export const MISSABLES_ID = 'missables'

export default function MissablePanel<T>({ views, unoptimized }: { views: AchievementView<T>[]; unoptimized: boolean }) {
  const { T, lang } = useLanguage()
  if (views.length === 0) return null

  return (
    <section id={MISSABLES_ID} aria-labelledby={`${MISSABLES_ID}-head`} className="scroll-mt-24 flex flex-col gap-3 pb-4 shadow-hairline-b">
      <CountHead id={`${MISSABLES_ID}-head`} label={T.gameInfoTable.missablesHead} count={views.length} tone="danger" />
      <ul className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(21.25rem,1fr))]">
        {views.map((v) => (
          <li key={v.entry.row.id}>
            <ListRow
              look="card"
              wrap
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
          </li>
        ))}
      </ul>
    </section>
  )
}
