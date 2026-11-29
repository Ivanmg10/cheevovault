import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import type { RecentHours } from '@/lib/recentHours'

const asHours = (data: unknown): RecentHours | null => {
  const hours = (data as { hours?: Partial<Record<keyof RecentHours, unknown>> } | null)?.hours
  return hours && Array.isArray(hours.ra) && Array.isArray(hours.steam) && Array.isArray(hours.psn) ? (hours as RecentHours) : null
}

/**
 * The hours of the last 30 days per game and platform (`GET /api/me/recent-hours`, the database only): the
 * home's "Most hours" card. `enabled` false (Xbox keeps no hours per day) asks for nothing.
 */
export function useRecentHours(enabled: boolean) {
  const { data: session, status } = useAuthSession()
  const { data, isLoading, error, refetch } = useRetryingRead(enabled && status === 'authenticated' ? '/api/me/recent-hours' : null, { parse: asHours, keepFor: session?.user?.id })
  return { hours: data, isLoading: enabled && (isLoading || status === 'loading'), error, refetch }
}
