import { useCallback, useState } from 'react'

/**
 * Builds the player's own wrap preview now (`POST /api/wrap/[year]/build`, only while the server has `WRAP_PREVIEW` on).
 * `build()` resolves true when it was kept, so the caller can read the wrap again. `error` is the route's code (or
 * `failed`); the page puts it into words with `wrapError`. A failure is not retried: it is the player's button to press again.
 */
export function useWrapBuild(year: number) {
  const [building, setBuilding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const build = useCallback(async (): Promise<boolean> => {
    setBuilding(true)
    setError(null)
    try {
      const res = await fetch(`/api/wrap/${year}/build`, { method: 'POST' })
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: unknown } | null
        setError(typeof body?.error === 'string' ? body.error : 'failed')
        return false
      }
      return true
    } catch (err) {
      console.error('[useWrapBuild]', err)
      setError('failed')
      return false
    } finally {
      setBuilding(false)
    }
  }, [year])

  return { build, building, error }
}
