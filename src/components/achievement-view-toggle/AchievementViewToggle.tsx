'use client'

import { IconLayoutGrid, IconList } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import SegmentedControl from '@/components/ui/SegmentedControl'

export type AchievementLayout = 'table' | 'mosaic'
export const ACHIEVEMENT_LAYOUTS = ['table', 'mosaic'] as const

const OPTIONS = [
  { layout: 'table', label: 'viewTable', icon: IconList },
  { layout: 'mosaic', label: 'viewMosaic', icon: IconLayoutGrid },
] as const

export default function AchievementViewToggle({ value, onChange }: { value: AchievementLayout; onChange: (layout: AchievementLayout) => void }) {
  const { T } = useLanguage()
  return (
    <SegmentedControl
      aria-label={T.gameInfoTable.viewLabel}
      size="md"
      value={value}
      onChange={onChange}
      options={OPTIONS.map(({ layout, label, icon }) => ({ value: layout, label: T.gameInfoTable[label], icon, compact: true }))}
    />
  )
}
