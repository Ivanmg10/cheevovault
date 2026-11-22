import { PLATFORM_VAR } from '@/components/wrap-page/wrapStyles'
import type { WrapScreen } from '@/utils/wrapStory'

const BASE = 'rgb(var(--bg-main))'

/**
 * The colour the story's stage takes, flat, mixed into the theme's ground: a chapter's screens wear their platform's, a game
 * of the year its cover's (`tint`, "r g b", read from the art; none until it is, or with the flat game card style), and every
 * other screen the year's first colour (`--wrap-a`, set by the wrap's root).
 */
export function stageColor(screen: WrapScreen, tint: string | null): string {
  if (screen.source) return `color-mix(in oklab, ${PLATFORM_VAR[screen.source]} 18%, ${BASE})`
  if (tint && (screen.id === 'goty-achievements' || screen.id === 'goty-hours')) return `color-mix(in oklab, rgb(${tint}) 18%, ${BASE})`
  return `color-mix(in oklab, var(--wrap-a) 10%, ${BASE})`
}

/** Which cover's colour a screen wears: the game of the year's, on its two screens. */
export function tintArt(screen: WrapScreen, art: { byAchievements: string | null; byHours: string | null }): string | null {
  return screen.id === 'goty-achievements' ? art.byAchievements : screen.id === 'goty-hours' ? art.byHours : null
}
