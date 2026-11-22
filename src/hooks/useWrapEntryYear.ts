import { useState } from 'react'
import { useIsClient } from '@/hooks/useIsClient'
import { wrapEntryYear } from '@/utils/wrapEntry'

/**
 * The year the way in points at right now in this browser's zone, or null: outside 25 December to 6 January (and with the
 * preview off) the top bar and the home make no request about the wrap at all. Null on the server and while hydrating, so
 * nothing about the date is drawn before the browser knows its zone. The moment is taken once: a tab left open across the
 * edge of the window catches up at the next load.
 */
export function useWrapEntryYear(preview: boolean): number | null {
  const client = useIsClient()
  const [now] = useState(() => Date.now())
  return client ? wrapEntryYear(now, Intl.DateTimeFormat().resolvedOptions().timeZone, preview) : null
}
