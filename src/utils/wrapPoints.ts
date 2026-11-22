import type { WrapSnapshot } from '@/types/wrap'

export type PeriodRow = { source: string; start: string; points: number }

/** The year's Vault Points from the month rows of `score_periods` (the caller has already gated them). */
export function wrapPoints(year: number, rows: PeriodRow[]): WrapSnapshot['points'] {
  const months = Array<number>(12).fill(0)
  const bySource: WrapSnapshot['points']['bySource'] = {}
  let total = 0
  for (const r of rows) {
    const [y, m] = r.start.split('-').map(Number)
    if (y !== year || !(m >= 1 && m <= 12) || !(r.points > 0)) continue
    months[m - 1] += r.points
    total += r.points
    const source = r.source as keyof typeof bySource
    bySource[source] = (bySource[source] ?? 0) + r.points
  }
  return { total, bySource, months }
}
