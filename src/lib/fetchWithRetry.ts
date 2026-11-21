const BASE_DELAY = 800
const TIMEOUT_MS = 20_000
const MAX_ATTEMPTS = 4

async function runWithRetry(url: string, maxAttempts: number): Promise<unknown> {
  let lastErr: unknown
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const res = await fetch(url, { signal: controller.signal })
      clearTimeout(timer)
      if (res.status >= 400 && res.status < 500) {
        // The body of a 4xx rides along (`body`, null when it is not JSON): a code or a flag the caller may need.
        const body = await Promise.resolve().then(() => res.json()).catch(() => null)
        throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status, body })
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.json()
    } catch (e) {
      clearTimeout(timer)
      lastErr = e
      const status = (e as { status?: number }).status
      if (status && status >= 400 && status < 500) throw e
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, BASE_DELAY * (attempt + 1)))
      }
    }
  }
  throw lastErr
}

const inFlight = new Map<string, Promise<unknown>>()

/**
 * A GET with retries, and one request for the same URL at a time: when several
 * components on a page ask for the same thing (the awards, the recent unlocks)
 * they share the one answer instead of each paying for it. Only while it is in
 * flight — a later call asks again, so a refetch is never answered from the past.
 * The parsed answer is shared, so a caller must copy it before changing it.
 */
export function fetchWithRetry(url: string, maxAttempts = MAX_ATTEMPTS): Promise<unknown> {
  const key = `${maxAttempts}:${url}`
  const running = inFlight.get(key)
  if (running) return running
  const request = runWithRetry(url, maxAttempts).finally(() => inFlight.delete(key))
  inFlight.set(key, request)
  return request
}

const MAX_BACKGROUND_RETRIES = 5

/**
 * The slow retry loop the data hooks run after fetchWithRetry gives up: 3 s,
 * 6 s, 12 s… capped at 30 s. Returns false when it is time to stop and show
 * the error instead — after MAX_BACKGROUND_RETRIES, or at once on a 4xx,
 * which asking again will not fix. Before this cap a failing endpoint left
 * its section loading forever.
 */
export function scheduleRetry(
  attempt: { current: number },
  timer: { current: ReturnType<typeof setTimeout> | undefined },
  retry: () => void,
  err?: unknown,
): boolean {
  const status = (err as { status?: number } | undefined)?.status
  if (status && status >= 400 && status < 500) return false
  if (attempt.current >= MAX_BACKGROUND_RETRIES) return false
  const delay = Math.min(3_000 * 2 ** attempt.current, 30_000)
  attempt.current++
  timer.current = setTimeout(retry, delay)
  return true
}
