import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import type { CollectionFacts } from '@/lib/collectionFacts'

const isMap = (v: unknown) => Boolean(v) && typeof v === 'object' && !Array.isArray(v)

const asFacts = (data: unknown): CollectionFacts | null => {
  const read = data as Partial<CollectionFacts> | null
  return isMap(read?.hardest) && isMap(read?.years) ? (read as CollectionFacts) : null
}

/**
 * How rare the hardest trophy of each finished PlayStation game is and the release year of the games the player's
 * groups looked up (`GET /api/collection/facts`, the database only), for two of the collection page's charts. Read by
 * whoever mounts it, so a page that does not show them never asks.
 */
export function useCollectionFacts() {
  const { data: session, status } = useAuthSession()
  const user = session?.user?.id
  const { data, isLoading, error, refetch } = useRetryingRead(status === 'authenticated' ? '/api/collection/facts' : null, { parse: asFacts, keepFor: user })
  return { facts: data, isLoading: isLoading || status === 'loading', error, refetch }
}
