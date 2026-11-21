import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import { WRAP_VERSION, type WrapSnapshot } from '@/types/wrap'

export type WrapRead = { data: WrapSnapshot; storySeenAt: string | null }

/** A good answer: a snapshot of the shape this code reads, with the lists the page walks. */
function asWrap(raw: unknown): WrapRead | null {
  const read = raw as Partial<WrapRead> | null
  const data = read?.data
  const ok = data && typeof data === 'object' && data.version === WRAP_VERSION && Array.isArray(data.unlocks) && Array.isArray(data.games) && Array.isArray(data.completed)
  return ok ? { data, storySeenAt: read.storySeenAt ?? null } : null
}

/**
 * The signed-in player's own wrap of a year (`GET /api/wrap/[year]`): the snapshot the job built ahead. `notReady` is
 * the 404 (nothing built yet: say so, do not retry), `preview` that 404's flag that the player may build it now
 * (`WRAP_PREVIEW`), `error` any other failure, with `refetch` to ask again.
 */
export function useWrap(year: number) {
  const { data: session, status } = useAuthSession()
  const user = session?.user?.id ? String(session.user.id) : undefined
  const read = useRetryingRead<WrapRead>(user ? `/api/wrap/${year}` : null, { parse: asWrap, keepFor: user })
  const notReady = read.error && read.errorStatus === 404
  return {
    wrap: read.data,
    isLoading: status === 'loading' || read.isLoading,
    notReady,
    preview: Boolean(notReady && (read.errorBody as { preview?: unknown } | null | undefined)?.preview === true),
    error: read.error && !notReady,
    refetch: read.refetch,
  }
}
