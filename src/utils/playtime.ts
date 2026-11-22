export type PlaytimeRow = { gameKey: string; day: string; minutes: number }

/**
 * Minutes played per game from `fromDay` to `toDay` (both inclusive, 'YYYY-MM-DD'): the total at the game's last row
 * on or before `toDay`, minus the total at its last row before `fromDay`. A game whose first row ever falls inside
 * the range starts from that row: it is a baseline, not played time. Never negative; games with none are left out.
 */
export function minutesInRange(rows: PlaytimeRow[], fromDay: string, toDay: string): Map<string, number> {
  const byGame = new Map<string, PlaytimeRow[]>()
  for (const r of rows) byGame.set(r.gameKey, [...(byGame.get(r.gameKey) ?? []), r])
  const out = new Map<string, number>()
  for (const [key, list] of byGame) {
    const sorted = list.sort((a, b) => a.day.localeCompare(b.day))
    const end = sorted.filter((r) => r.day <= toDay).at(-1)
    if (!end) continue
    const start = sorted.filter((r) => r.day < fromDay).at(-1) ?? sorted[0]
    const minutes = end.minutes - start.minutes
    if (minutes > 0) out.set(key, minutes)
  }
  return out
}
