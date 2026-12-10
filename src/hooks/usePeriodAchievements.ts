import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import { useLanguage } from '@/context/LanguageContext'
import type { PeriodKind } from '@/utils/periodRange'
import type { RecentAchievement } from '@/types/types'

export type PeriodRequest = { source: 'ra' | 'steam' | 'psn'; kind: PeriodKind; start: string }

const asAchievements = (data: unknown): RecentAchievement[] | null => {
  const list = (data as { achievements?: unknown } | null)?.achievements
  return Array.isArray(list) ? (list as RecentAchievement[]) : null
}

/**
 * The achievements of one Vault Points period (`GET /api/me/period-achievements`), read when a row of the Best
 * performance card is clicked: `req` null asks for nothing. Never painted from an older answer: each click reads again.
 */
export function usePeriodAchievements(req: PeriodRequest | null) {
  const { status } = useAuthSession()
  const { lang } = useLanguage()
  const url = req && status === 'authenticated' ? `/api/me/period-achievements?source=${req.source}&kind=${req.kind}&start=${req.start}&lang=${lang}` : null
  const { data, isLoading, error, refetch } = useRetryingRead(url, { parse: asAchievements })
  return { achievements: data, isLoading, error, refetch }
}
