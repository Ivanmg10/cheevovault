import { useState } from 'react'
import { useIsClient } from '@/hooks/useIsClient'
import { wrapLatestYear } from '@/utils/wrapEntry'

/** The newest year with a wrap to show in this browser's calendar (or null before the first): where the way in that stays after the window points. */
export function useWrapLatestYear(preview: boolean): number | null {
  const client = useIsClient()
  const [now] = useState(() => Date.now())
  return client ? wrapLatestYear(now, Intl.DateTimeFormat().resolvedOptions().timeZone, preview) : null
}
