'use client'

import { AnimatePresence } from 'framer-motion'
import dynamic from 'next/dynamic'
import { useLanguage } from '@/context/LanguageContext'
import { formatDay, formatMonth } from '@/utils/dates'
import type { OpenedPeriod } from '@/hooks/usePeriodPicker'

// Downloaded the first time it opens, not with the page.
const DayAchievementsModal = dynamic(() => import('@/components/day-achievements-modal/DayAchievementsModal'), { loading: () => null })
const PeriodAchievementsModal = dynamic(() => import('@/components/period-achievements-modal/PeriodAchievementsModal'), { loading: () => null })

/** The dialog of the period just opened in the Best performance card: its day, week or month with the achievements it scored. */
export default function MainPageBestPeriodAchievements({ opened, onClose }: { opened: OpenedPeriod | null; onClose: () => void }) {
  const { T, lang } = useLanguage()
  return (
    <AnimatePresence>
      {opened?.kind === 'day' && <DayAchievementsModal date={opened.start} achievements={opened.achievements} utc onClose={onClose} />}
      {opened?.kind === 'week' && (
        <PeriodAchievementsModal
          title={T.cards.bestWeek}
          hint={T.cards.weekOf.replace('{date}', formatDay(opened.start, lang))}
          empty={T.dayModal.empty}
          achievements={opened.achievements}
          onClose={onClose}
        />
      )}
      {opened?.kind === 'month' && (
        <PeriodAchievementsModal
          title={`${T.cards.bestMonth} · ${formatMonth(opened.start, lang)}`}
          empty={T.dayModal.empty}
          achievements={opened.achievements}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}
