import { useEffect, useMemo, useState } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { useConsoleVisibility } from '@/hooks/useConsoleVisibility'
import { usePeriodAchievements } from '@/hooks/usePeriodAchievements'
import { useWhenChanged } from '@/hooks/useWhenChanged'
import { notify } from '@/lib/notify'
import { parseUnlockTime } from '@/utils/dates'
import { periodRange, type PeriodKind } from '@/utils/periodRange'
import type { GameSource } from '@/types/game'
import type { RecentAchievement } from '@/types/types'

export type PickedPeriod = { kind: PeriodKind; start: string }
export type OpenedPeriod = PickedPeriod & { achievements: RecentAchievement[] }

/**
 * What a click on a period of the Best performance card does: RA, Steam and PlayStation read the period's
 * achievements from the server (`busy` while they load, a toast if that fails), Xbox cuts them from its year.
 * `opened` is the period once its list is in (without the games on unticked consoles); `close` forgets it.
 */
export function usePeriodPicker(platform: GameSource, xboxYear: RecentAchievement[]) {
  const { T } = useLanguage()
  const { isShown } = useConsoleVisibility()
  const [picked, setPicked] = useState<PickedPeriod | null>(null)
  const request = picked && platform !== 'xbox' ? { source: platform, ...picked } : null
  const { achievements, isLoading, error, refetch } = usePeriodAchievements(request)

  useWhenChanged([platform], () => setPicked(null))
  useEffect(() => {
    if (error) notify.error(T.toast.periodLoadFailed)
  }, [error, T])

  const list = useMemo(() => {
    if (!picked) return null
    if (platform !== 'xbox') return achievements?.filter(isShown) ?? null
    const range = periodRange(picked.kind, picked.start)
    if (!range) return null
    return xboxYear.filter((a) => {
      const t = parseUnlockTime(a.Date) / 1000
      return t >= range.from && t < range.to
    })
  }, [picked, platform, achievements, xboxYear, isShown])

  const pick = (period: PickedPeriod) => {
    // The same period after a failure is asked again: the URL has not changed, so the read would not start by itself.
    if (error && picked?.kind === period.kind && picked.start === period.start) refetch()
    else setPicked(period)
  }

  return {
    pick,
    close: () => setPicked(null),
    /** The kind whose list is on its way. */
    busy: picked && platform !== 'xbox' && isLoading ? picked.kind : null,
    opened: picked && list ? { ...picked, achievements: list } : null,
  }
}
