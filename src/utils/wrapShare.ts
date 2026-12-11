import type { WrapSnapshot } from '@/types/wrap'
import type { WrapView } from '@/utils/wrapView'

/**
 * What the share image can carry (docs/wrap-plan.md → The share image). Each pick is a block of the image, except
 * `name`, which only changes its title. The closed list is what the route accepts: anything else is dropped.
 */
export const SHARE_PICKS = ['achievements', 'game', 'finished', 'streak', 'rarest', 'platforms', 'ra', 'psn', 'steam', 'archetype', 'name'] as const
export type SharePick = (typeof SHARE_PICKS)[number]

/** What the canvas ticks to begin with. */
export const DEFAULT_PICKS: readonly SharePick[] = ['achievements', 'game', 'finished', 'streak', 'name']

/** The image holds four blocks at most (the name is not one). */
export const MAX_BLOCKS = 4

const isPick = (value: string): value is SharePick => (SHARE_PICKS as readonly string[]).includes(value)
export const blocksOf = (picks: readonly SharePick[]) => picks.filter((p) => p !== 'name')

/**
 * The picks of a query ("achievements,game,name"): the known ones, once each, in the image's own order. Unknown values are
 * dropped, and when none is left the defaults stand, so the route never draws an empty image. At most four blocks.
 */
export function parsePicks(raw: string | null | undefined): SharePick[] {
  const asked = new Set((raw ?? '').split(',').map((s) => s.trim()).filter(isPick))
  const picks = SHARE_PICKS.filter((p) => asked.has(p))
  if (!picks.length) return [...DEFAULT_PICKS]
  let blocks = 0
  return picks.filter((p) => p === 'name' || ++blocks <= MAX_BLOCKS)
}

/** The picks the wrap has something for: a block with no data is not offered (the same rules the image uses to leave one out). */
export function availablePicks(view: WrapView): SharePick[] {
  const { snapshot: s, year } = view
  const has: Record<SharePick, boolean> = {
    achievements: year.total > 0,
    game: Boolean(view.byAchievements),
    finished: view.finished.length > 0,
    streak: Boolean(year.streak),
    rarest: s.rarest.length > 0,
    platforms: view.platforms.length > 1,
    ra: Boolean(s.ra && s.ra.unlocks > 0),
    psn: Boolean(s.psn && Object.values(s.psn.grades).some((n) => n > 0)),
    steam: Boolean(s.steam && (s.steam.perfect > 0 || s.steam.avgRarity !== null)),
    archetype: year.total > 0,
    name: true,
  }
  return SHARE_PICKS.filter((p) => has[p])
}

/** The picks the dialog starts with: the canvas's defaults that the wrap has data for. */
export const startingPicks = (available: readonly SharePick[]): SharePick[] => DEFAULT_PICKS.filter((p) => available.includes(p))

/**
 * One pick turned on or off. A fifth block is refused, and so is emptying the image: the last pick stays (the route would
 * answer the defaults for none, and the preview would not match the boxes).
 */
export function togglePick(picks: readonly SharePick[], pick: SharePick, on: boolean): SharePick[] {
  const next = on ? [...new Set([...picks, pick])] : picks.filter((p) => p !== pick)
  if (!next.length || blocksOf(next).length > MAX_BLOCKS) return [...picks]
  return SHARE_PICKS.filter((p) => next.includes(p))
}

/** The image's address: the picks, the browser's time zone (the days are counted in it) and the language. */
export function shareImageUrl(year: number, picks: readonly SharePick[], zone: string, lang: string): string {
  return `/api/wrap/${year}/image?${new URLSearchParams({ picks: picks.join(','), tz: zone, lang })}`
}

/** The file's name when it is saved. */
export const shareFileName = (year: number) => `cheevovault-${year}.png`

/**
 * How many covers of a row fit in `maxWidth` at `height` with `gap` between them, in order, and never fewer than one:
 * each cover has its own ratio (width over height), so the row takes what fits rather than cutting a cover.
 */
export function fitCovers<T extends { ratio: number }>(items: readonly T[], height: number, maxWidth: number, gap: number): T[] {
  const row: T[] = []
  let width = 0
  for (const item of items) {
    const next = width + (row.length ? gap : 0) + height * item.ratio
    if (row.length && next > maxWidth) break
    row.push(item)
    width = next
  }
  return row
}

/**
 * The snapshot an image is drawn from, Xbox taken out: the image is made to be shown to others, and Xbox is shown to nobody
 * but admins while it is admin-only (CLAUDE.md). An admin's own wrap page keeps it.
 */
export function withoutXbox(snapshot: WrapSnapshot): WrapSnapshot {
  if (!snapshot.platforms.includes('xbox')) return snapshot
  const keep = <T extends { source: string }>(list: T[]) => list.filter((x) => x.source !== 'xbox')
  return {
    ...snapshot,
    platforms: snapshot.platforms.filter((p) => p !== 'xbox'),
    unlocks: snapshot.unlocks.filter((u) => u[1] !== 'xbox'),
    games: keep(snapshot.games),
    gamesPlayed: snapshot.gamesPlayed - snapshot.games.filter((g) => g.source === 'xbox').length,
    gamesNew: snapshot.gamesNew - snapshot.games.filter((g) => g.source === 'xbox' && g.isNew).length,
    completed: keep(snapshot.completed),
    rarest: keep(snapshot.rarest),
    xbox: undefined,
  }
}
