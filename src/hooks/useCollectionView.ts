import { useStoredChoice } from '@/hooks/useStoredChoice'

export const COLLECTION_VIEWS = ['order', 'year', 'month'] as const
export type CollectionView = (typeof COLLECTION_VIEWS)[number]

/**
 * How the collection page lists all the games: in the player's own order (the home's), by year or by month. Remembered
 * in this browser and, as `collection-view` in syncedPreferences, on the account.
 */
export function useCollectionView() {
  return useStoredChoice<CollectionView>('collection-view', COLLECTION_VIEWS, 'order')
}
