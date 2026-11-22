import type { GameSource } from '@/types/game'
import type { WrapView } from '@/utils/wrapView'

/**
 * The wrap's story: the page's blocks one at a time, in the page's own order (docs/wrap-plan.md → The screens). Which
 * screens a player gets is decided here, from the same view model as the page: a screen whose data is missing is left out,
 * never drawn empty. The intro is the first screen of the first act and the end the last of the last, as the canvas has them.
 */
export const WRAP_ACT_IDS = ['year', 'games', 'rhythm', 'platforms', 'place'] as const
export type WrapActId = (typeof WRAP_ACT_IDS)[number]

export type WrapScreenId =
  | 'intro' | 'total' | 'split'
  | 'goty-achievements' | 'goty-hours' | 'finished'
  | 'months' | 'streak' | 'hours' | 'ends' | 'rarest'
  | 'chapter' | 'platform-finished' | 'ra-top' | 'ra-modes' | 'ra-valuable' | 'ra-ratio' | 'ra-consoles'
  | 'played' | 'steam-figures' | 'steam-rare' | 'psn-grades' | 'psn-consoles' | 'xbox'
  | 'place' | 'points' | 'archetype' | 'end'

export type WrapScreen = {
  /** Unique in a story: the id, and the platform for what a chapter repeats. */
  key: string
  id: WrapScreenId
  act: WrapActId
  /** The platform a chapter's screens belong to (they wear its colour). */
  source?: GameSource
  /** A chapter's place among the platforms. */
  chapter?: { n: number; total: number }
}

const present = (ids: (WrapScreenId | false | null | undefined | 0)[]): WrapScreenId[] => ids.filter((id): id is WrapScreenId => Boolean(id))

/** What each platform's chapter has after its title screen, in order, each when its data is there. */
function chapterScreens(view: WrapView, source: GameSource): WrapScreenId[] {
  const { snapshot } = view
  if (source === 'ra' && snapshot.ra) {
    const { ra } = snapshot
    return present([
      view.raTop.length > 1 && 'ra-top',
      (view.played.ra?.length ?? 0) > 0 && 'played',
      ra.hardcore + ra.softcore > 0 && 'ra-modes',
      ra.mostValuable && 'ra-valuable',
      ra.points > 0 && ra.retroRatio !== null && 'ra-ratio',
      ra.consoles.length > 0 && 'ra-consoles',
    ])
  }
  if (source === 'steam' && snapshot.steam) {
    const { steam } = snapshot
    return present([(view.played.steam?.length ?? 0) > 0 && 'played', (steam.avgRarity !== null || steam.perfect > 0) && 'steam-figures', steam.rarest.length > 0 && 'steam-rare'])
  }
  if (source === 'psn' && snapshot.psn) {
    const { psn } = snapshot
    return present([
      (view.played.psn?.length ?? 0) > 0 && 'played',
      Object.values(psn.grades).reduce((a, b) => a + b, 0) > 0 && 'psn-grades',
      psn.ps4.unlocks + psn.ps5.unlocks > 0 && 'psn-consoles',
    ])
  }
  return source === 'xbox' && snapshot.xbox ? ['xbox'] : []
}

export function storyScreens(view: WrapView): WrapScreen[] {
  const { snapshot, year } = view
  const screens: WrapScreen[] = []
  const add = (act: WrapActId, id: WrapScreenId, extra: Partial<WrapScreen> = {}) => screens.push({ key: extra.source ? `${id}:${extra.source}` : id, id, act, ...extra })

  add('year', 'intro')
  add('year', 'total')
  if (view.platforms.length > 1) add('year', 'split')
  if (view.byAchievements) add('games', 'goty-achievements')
  if (view.byHours) add('games', 'goty-hours')
  if (view.finished.length > 0) add('games', 'finished')
  if (year.bestDay) add('rhythm', 'months')
  if (year.streak) add('rhythm', 'streak')
  if (year.peakHour !== null && year.total >= 10) add('rhythm', 'hours')
  if (year.first) add('rhythm', 'ends')
  if (snapshot.rarest.length > 0) add('rhythm', 'rarest')
  const chapters = view.platforms.filter((p) => (p === 'xbox' ? snapshot.xbox : snapshot[p]))
  chapters.forEach((source, i) => {
    add('platforms', 'chapter', { source, chapter: { n: i + 1, total: chapters.length } })
    if (view.finished.some((g) => g.source === source)) add('platforms', 'platform-finished', { source })
    for (const id of chapterScreens(view, source)) add('platforms', id, { source })
  })
  if (view.comparisons.length > 0) add('place', 'place')
  if (snapshot.points.total > 0) add('place', 'points')
  add('place', 'archetype')
  add('place', 'end')
  return screens
}

/** The acts that have screens, each with the index of its first one: what the story's bar jumps to. */
export function storyActs(screens: WrapScreen[]): { act: WrapActId; first: number }[] {
  return WRAP_ACT_IDS.flatMap((act) => {
    const first = screens.findIndex((s) => s.act === act)
    return first >= 0 ? [{ act, first }] : []
  })
}

/** Between two screens the curtain passes when the act or the platform changes; inside one they slide. */
export const crossesCurtain = (from: WrapScreen, to: WrapScreen) => from.act !== to.act || from.source !== to.source
