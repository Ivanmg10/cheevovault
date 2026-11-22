import { useWrapEntry } from '@/context/WrapEntryContext'
import { useWrapLatestYear } from '@/hooks/useWrapLatestYear'
import { useWrapStatus } from '@/hooks/useWrapStatus'

/**
 * The year of the wrap the account page links to, once it is ready, and null until then (or when there is none): the way
 * in that stays after 6 January. Inside the window it takes the answer the top bar already read; otherwise it reads the
 * latest year's status itself, on this page only.
 */
export function useWrapAccountLink(): number | null {
  const entry = useWrapEntry()
  const latest = useWrapLatestYear(entry.preview)
  const shared = latest !== null && latest === entry.year
  const own = useWrapStatus(latest !== null && !shared ? latest : null)
  const status = shared ? entry.status : own.status
  return latest !== null && status?.ready ? latest : null
}
