import { useStoredChoice } from '@/hooks/useStoredChoice'
import { ACHIEVEMENT_LAYOUTS, type AchievementLayout } from '@/components/achievement-view-toggle/AchievementViewToggle'

export function useAchievementLayout() {
  return useStoredChoice<AchievementLayout>('game-achievement-layout', ACHIEVEMENT_LAYOUTS, 'table')
}
