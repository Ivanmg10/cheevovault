import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import type { HourRows } from '@/utils/collectionCharts'

const asRows = (data: unknown): HourRows | null => {
  const rows = (data as { rows?: unknown } | null)?.rows
  return rows && typeof rows === 'object' && !Array.isArray(rows) ? (rows as HourRows) : null
}

/**
 * The hours kept per day of the player's finished games (`GET /api/collection/hours`, the database only), for the
 * collection page's "hours of each 100 %" chart. Read by whoever mounts it, so a page that does not show it never asks.
 */
export function useCollectionHours() {
  const { data: session, status } = useAuthSession()
  const user = session?.user?.id
  const { data, isLoading, error, refetch } = useRetryingRead(status === 'authenticated' ? '/api/collection/hours' : null, { parse: asRows, keepFor: user })
  return { rows: data, isLoading: isLoading || status === 'loading', error, refetch }
}
