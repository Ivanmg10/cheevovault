export type PeriodKind = 'day' | 'week' | 'month'

const DAY_S = 86_400

/**
 * The UTC range of a Vault Points period, in unix seconds, `[from, to)`: a day, a Monday-UTC week or a month.
 * Null when `start` is not a real date of that kind (a week must start on a Monday, a month on the 1st).
 */
export function periodRange(kind: PeriodKind, start: string): { from: number; to: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return null
  const ms = Date.parse(`${start}T00:00:00Z`)
  const date = new Date(ms)
  if (Number.isNaN(ms) || date.toISOString().slice(0, 10) !== start) return null
  const from = ms / 1000
  if (kind === 'day') return { from, to: from + DAY_S }
  if (kind === 'week') return date.getUTCDay() === 1 ? { from, to: from + 7 * DAY_S } : null
  if (date.getUTCDate() !== 1) return null
  return { from, to: Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) / 1000 }
}

/** Whether the period has ended, so it can no longer gain achievements. */
export function isClosedPeriod(kind: PeriodKind, start: string, now = Date.now()): boolean {
  const range = periodRange(kind, start)
  return range !== null && range.to * 1000 <= now
}

/** Whether the period started within the last 365 days: how far back Xbox's year, the only one the browser holds, reaches. */
export function startedWithinYear(start: string, now = Date.now()): boolean {
  return now - Date.parse(`${start}T00:00:00Z`) <= 365 * 86_400_000
}

/** How many of the last periods of each kind the Best performance card draws. */
export const RECENT_COUNT: Record<PeriodKind, number> = { day: 30, week: 16, month: 12 }

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** The starts of the last `RECENT_COUNT[kind]` UTC periods, oldest first, the current one last. */
export function recentStarts(kind: PeriodKind, now = Date.now()): string[] {
  const d = new Date(now)
  const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]
  const n = RECENT_COUNT[kind]
  return Array.from({ length: n }, (_, i) => {
    const back = n - 1 - i
    if (kind === 'month') return iso(Date.UTC(y, m - back, 1))
    if (kind === 'week') return iso(Date.UTC(y, m, day - ((d.getUTCDay() + 6) % 7) - 7 * back))
    return iso(Date.UTC(y, m, day - back))
  })
}
