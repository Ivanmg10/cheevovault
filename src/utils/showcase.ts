import { parseUnlockTime, unlockIso } from '@/utils/dates'
import type { GameSource } from '@/types/game'
import { GAME_SOURCES } from '@/utils/gameRef'
import { raBadgeUrl } from '@/utils/raAssets'

/** How many achievements a showcase holds. */
export const SHOWCASE_MAX = 5

/**
 * An earned achievement as the showcase keeps it: one shape for every platform.
 * `achievementKey` is RA's achievement id, Steam's apiname, PSN's trophy id or
 * Xbox's achievement id, as text.
 */
export type ShowcaseEntry = {
  source: GameSource
  gameId: number
  achievementKey: string
  gameTitle: string
  title: string
  description: string | null
  badge: string | null
  /** When it was earned (ISO); the showcase takes earned achievements only. */
  earnedAt: string
}

export type ShowcaseItem = ShowcaseEntry & { id: number; position: number }

export function showcaseSlots(items: ShowcaseItem[]): (ShowcaseItem | null)[] {
  const cells = Array<ShowcaseItem | null>(SHOWCASE_MAX).fill(null)
  const leftovers: ShowcaseItem[] = []
  for (const item of items) {
    if (cells[item.position] === null) cells[item.position] = item
    else leftovers.push(item)
  }
  return cells.map((item) => item ?? leftovers.shift() ?? null)
}

const DAY = 86400000

export const showcaseKey = (e: Pick<ShowcaseEntry, 'source' | 'gameId' | 'achievementKey'>) => `${e.source}:${e.gameId}:${e.achievementKey}`

const text = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null)

/**
 * An entry from a request, checked: known platform, sane ids and lengths, an
 * https badge, and an earned date that is a date and not in the future. Null
 * when anything is off. That it was really earned is the client's word
 * (ponytail: checked against the platform only if lying here ever matters).
 */
export function parseShowcaseEntry(v: unknown, now: number = Date.now()): ShowcaseEntry | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const source = GAME_SOURCES.find((s) => s === o.source)
  const gameId = o.gameId
  const achievementKey = text(o.achievementKey, 100)
  const gameTitle = text(o.gameTitle, 200)
  const title = text(o.title, 200)
  const description = o.description == null || o.description === '' ? null : text(o.description, 1000)
  const badge = o.badge == null || o.badge === '' ? null : text(o.badge, 500)
  const earnedAt = typeof o.earnedAt === 'string' ? Date.parse(o.earnedAt) : NaN
  if (!source || !Number.isInteger(gameId) || (gameId as number) <= 0 || (gameId as number) > 2147483647) return null
  if (!achievementKey || !gameTitle || !title) return null
  if (o.description != null && o.description !== '' && description === null) return null
  if (badge !== null && !badge.startsWith('https://')) return null
  if (o.badge != null && o.badge !== '' && badge === null) return null
  if (Number.isNaN(earnedAt) || earnedAt > now + DAY) return null
  return { source, gameId: gameId as number, achievementKey, gameTitle, title, description, badge, earnedAt: new Date(earnedAt).toISOString() }
}

/** An RA achievement as a showcase entry, if it was earned (hardcore first); null otherwise. */
export function raShowcaseEntry(
  a: { ID: number; Title: string; Description?: string | null; BadgeName?: string | null; DateEarned?: string | null; DateEarnedHardcore?: string | null },
  gameId: number,
  gameTitle: string,
): ShowcaseEntry | null {
  const earned = a.DateEarnedHardcore || a.DateEarned
  const at = earned ? parseUnlockTime(earned) : NaN
  if (Number.isNaN(at)) return null
  return {
    source: 'ra',
    gameId,
    achievementKey: String(a.ID),
    gameTitle,
    title: a.Title,
    description: a.Description || null,
    badge: raBadgeUrl(a.BadgeName) ?? null,
    earnedAt: new Date(at).toISOString(),
  }
}

/**
 * One achievement of a game in the showcase picker: earned ones carry their
 * `entry` (what the showcase would keep); the rest are shown, greyed, to see
 * what is left. `concealed` is a hidden one not yet earned: no name or badge.
 */
export type ShowcaseChoice = {
  key: string
  title: string
  description: string | null
  badge: string | null
  earnedAt: string | null
  concealed: boolean
  entry: ShowcaseEntry | null
}

export type ChoiceInput = {
  key: string
  title: string
  description?: string | null
  badge?: string | null
  earnedAt?: string | null
  hidden?: boolean
}

/** A game's achievements as picker choices, earned first (newest first), then the rest in the game's order. */
export function showcaseChoices(source: ShowcaseEntry['source'], gameId: number, gameTitle: string, list: ChoiceInput[]): ShowcaseChoice[] {
  const choices = list.map((a) => {
    const earnedAt = unlockIso(a.earnedAt)
    const concealed = Boolean(a.hidden) && !earnedAt
    return {
      key: a.key,
      title: a.title,
      description: concealed ? null : a.description || null,
      badge: concealed ? null : a.badge || null,
      earnedAt,
      concealed,
      entry: earnedAt
        ? { source, gameId, achievementKey: a.key, gameTitle, title: a.title, description: a.description || null, badge: a.badge || null, earnedAt }
        : null,
    }
  })
  const earned = choices.filter((c) => c.earnedAt).sort((a, b) => b.earnedAt!.localeCompare(a.earnedAt!))
  return [...earned, ...choices.filter((c) => !c.earnedAt)]
}
