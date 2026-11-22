import { useCallback, useRef } from 'react'
import { useAuthSession } from '@/hooks/useAuthSession'

const RETRY_MS = 1500

/**
 * Tells the server the player saw the story of a year's wrap (`POST /api/wrap/[year]/seen`), so later visits open the page.
 * Returns `markSeen`, which sends it once: a second call while the first is sent or done does nothing. A failure is silent
 * for the player (the story stays available and the next visit simply opens it again), but it is logged and a 5xx or a network
 * error is tried once more; a 4xx is not (asking again will not fix it). After a failed mark a later call tries again.
 */
export function useWrapSeen(year: number) {
  const { status } = useAuthSession()
  const sent = useRef(false)
  const signedIn = status === 'authenticated'

  return useCallback(async () => {
    if (!signedIn || sent.current) return
    sent.current = true
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(`/api/wrap/${year}/seen`, { method: 'POST' })
        if (res.ok) return
        console.error('[wrap seen]', res.status)
        if (res.status < 500) break
      } catch (err) {
        console.error('[wrap seen]', err)
      }
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
    }
    sent.current = false
  }, [year, signedIn])
}
