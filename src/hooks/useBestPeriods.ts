import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import type { BestPeriods } from '@/lib/bestPeriods'

const asPeriods = (data: unknown): BestPeriods | null => {
  const periods = (data as { periods?: Partial<BestPeriods> } | null)?.periods
  return periods && typeof periods.recent === 'object' && periods.recent !== null ? (periods as BestPeriods) : null
}

/**
 * The best day, week and month in Vault Points of every platform added up, over the whole history
 * (`GET /api/me/best-periods`, the database only): the home's Best performance card.
 */
export function useBestPeriods() {
  const { data: session, status } = useAuthSession()
  const { data, isLoading, error, refetch } = useRetryingRead(status === 'authenticated' ? '/api/me/best-periods' : null, { parse: asPeriods, keepFor: session?.user?.id })
  return { periods: data, isLoading: isLoading || status === 'loading', error, refetch }
}
