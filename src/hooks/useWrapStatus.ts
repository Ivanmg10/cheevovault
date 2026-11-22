import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import type { WrapEntryFigures } from '@/lib/wrapStore'

export type WrapStatusRead = { ready: boolean; seen: boolean; preview: boolean; figures?: WrapEntryFigures }

/** A good answer: `ready` and `seen` as booleans, and the banner's figures whenever it is ready. */
function asStatus(raw: unknown): WrapStatusRead | null {
  const read = raw as Partial<WrapStatusRead> | null
  if (!read || typeof read.ready !== 'boolean') return null
  const figures = read.figures
  if (read.ready && !(figures && Array.isArray(figures.covers) && typeof figures.achievements === 'number')) return null
  return { ready: read.ready, seen: read.seen === true, preview: read.preview === true, ...(read.ready && { figures }) }
}

/**
 * The light read of the player's own wrap (`GET /api/wrap/[year]/status`): ready or not, seen or not, and the banner's
 * figures. `year` null asks for nothing (outside the way in's window, with the preview off): no request is made at all.
 * Waits for the session, as every read does. A failed read is `error` and the entry simply does not show; it retries in
 * the background like every GET.
 */
export function useWrapStatus(year: number | null) {
  const { data: session, status } = useAuthSession()
  const user = session?.user?.id ? String(session.user.id) : undefined
  const read = useRetryingRead<WrapStatusRead>(user && year !== null ? `/api/wrap/${year}/status` : null, { parse: asStatus, keepFor: user })
  return {
    status: read.data,
    isLoading: year !== null && (status === 'loading' || read.isLoading),
    error: read.error,
    refetch: read.refetch,
  }
}
