import { dayIn } from '@/utils/dates'
import { WRAP_YEARS, wrapYear } from '@/utils/wrap'

/** "YYYY-MM-DD" of `now` in `zone` split as the year and "MM-DD", the form `WrapYear.opens` and `closes` use. */
function monthDay(now: Date | number, zone?: string): { year: number; md: string } {
  const day = dayIn(now, zone)
  return { year: Number(day.slice(0, 4)), md: day.slice(5) }
}

/**
 * The year whose way in is open at `now` in `zone` (the browser's own): from 25 December of the year to 6 January of the next,
 * whole days at both ends. Null outside it, or for a year with no colour pair.
 */
export function wrapWindowOpen(now: Date | number, zone?: string): number | null {
  const { year, md } = monthDay(now, zone)
  const start = wrapYear(year)
  if (start && md >= start.opens) return year
  const before = wrapYear(year - 1)
  return before && md <= before.closes ? year - 1 : null
}

/**
 * The year the entry points at: the one whose window is open, or, with the preview on, the year being lived (a wrap can be
 * built now to try it). Null when neither has a colour pair.
 */
export function wrapEntryYear(now: Date | number, zone: string | undefined, preview: boolean): number | null {
  const open = wrapWindowOpen(now, zone)
  if (open !== null || !preview) return open
  const { year } = monthDay(now, zone)
  return wrapYear(year) ? year : null
}

/**
 * The newest year with a wrap to show: the one whose 25 December has been reached (or, with the preview on, the year being
 * lived), the way to it that stays after the window. Null before the first year's.
 */
export function wrapLatestYear(now: Date | number, zone: string | undefined, preview: boolean): number | null {
  const { year, md } = monthDay(now, zone)
  const reached = (y: number) => y < year || (y === year && (preview || md >= (wrapYear(y)?.opens ?? '12-25')))
  const years = WRAP_YEARS.map((y) => y.year).filter(reached)
  return years.length ? Math.max(...years) : null
}
