import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'

/** Game key to the day ("2026-03-09") the game was first played. */
export type CollectionFirsts = Record<string, string>

const asFirsts = (data: unknown): CollectionFirsts | null => {
  const firsts = (data as { firsts?: unknown } | null)?.firsts
  return firsts && typeof firsts === 'object' && !Array.isArray(firsts) ? (firsts as CollectionFirsts) : null
}

/**
 * The first day each of the player's finished games was played (`GET /api/collection/firsts`, the database only), for
 * the collection page's "first to last". Read by whoever mounts it, so a page that does not show it never asks.
 */
export function useCollectionFirsts() {
  const { data: session, status } = useAuthSession()
  const user = session?.user?.id
  const { data, isLoading, error, refetch } = useRetryingRead(status === 'authenticated' ? '/api/collection/firsts' : null, { parse: asFirsts, keepFor: user })
  return { firsts: data, isLoading: isLoading || status === 'loading', error, refetch }
}
