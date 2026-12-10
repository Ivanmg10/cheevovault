import { useEffect, useState } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { useConsoleVisibility } from '@/hooks/useConsoleVisibility'
import { usePeriodAchievements, type PeriodRequest } from '@/hooks/usePeriodAchievements'
import { useWhenChanged } from '@/hooks/useWhenChanged'
import { notify } from '@/lib/notify'
import { parseUnlockTime } from '@/utils/dates'
import { periodRange, type PeriodKind } from '@/utils/periodRange'
import type { GameSource } from '@/types/game'
import type { RecentAchievement } from '@/types/types'

export type PickedPeriod = { kind: PeriodKind; start: string }
export type OpenedPeriod = PickedPeriod & { achievements: RecentAchievement[] }

const byDateDesc = (a: RecentAchievement, b: RecentAchievement) => b.Date.localeCompare(a.Date)

/**
 * What a click on a period of the Best performance card does, for every linked platform at once: RA, Steam and
 * PlayStation read the period's achievements from the server in parallel (`busy` while any is on its way, a toast if
 * one fails: the others still open), Xbox cuts them from the year the browser holds (an older period has none of it).
 * `opened` is the period once every list is in or failed (without the games on unticked consoles); `close` forgets it.
 */
export function usePeriodPicker(linked: GameSource[], xboxYear: RecentAchievement[]) {
  const { T } = useLanguage()
  const { isShown } = useConsoleVisibility()
  const [picked, setPicked] = useState<PickedPeriod | null>(null)
  const ask = (source: PeriodRequest['source']) => (picked && linked.includes(source) ? { source, ...picked } : null)
  const reads = [usePeriodAchievements(ask('ra')), usePeriodAchievements(ask('steam')), usePeriodAchievements(ask('psn'))]
  const asked = reads.filter((_, i) => linked.includes((['ra', 'steam', 'psn'] as const)[i]))
  const loading = asked.some((r) => r.isLoading)
  const failed = asked.some((r) => r.error)

  useWhenChanged([linked.join()], () => setPicked(null))
  useEffect(() => {
    if (failed) notify.error(T.toast.periodLoadFailed)
  }, [failed, T])

  const listOf = (period: PickedPeriod): RecentAchievement[] | null => {
    if (asked.some((r) => !r.error && !r.achievements)) return null
    const range = periodRange(period.kind, period.start)
    const xbox = linked.includes('xbox') && range
      ? xboxYear.filter((a) => {
          const t = parseUnlockTime(a.Date) / 1000
          return t >= range.from && t < range.to
        })
      : []
    return [...asked.flatMap((r) => r.achievements ?? []), ...xbox].filter(isShown).sort(byDateDesc)
  }
  const list = picked ? listOf(picked) : null

  const pick = (period: PickedPeriod) => {
    // The same period after a failure is asked again: the URL has not changed, so the read would not start by itself.
    if (failed && picked?.kind === period.kind && picked.start === period.start) asked.filter((r) => r.error).forEach((r) => r.refetch())
    else setPicked(period)
  }

  return {
    pick,
    close: () => setPicked(null),
    /** The period whose lists are on their way. */
    busy: picked && loading ? picked : null,
    opened: picked && list ? { ...picked, achievements: list } : null,
  }
}
