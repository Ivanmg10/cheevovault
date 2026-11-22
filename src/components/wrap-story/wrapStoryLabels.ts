import type { Translations } from '@/translations/en'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import type { WrapScreen } from '@/utils/wrapStory'
import type { WrapView } from '@/utils/wrapView'

/**
 * What a screen reader is told when the story reaches it: the screen's main figure or name, as the block itself says it. The
 * story announces this and "3 of 12" in a polite live region, once per screen.
 */
export function screenLabel(screen: WrapScreen, view: WrapView, T: Translations, lang: string): string {
  const { wrap } = T
  const { year, snapshot } = view
  const platform = screen.source ? PLATFORM_NAME[screen.source] : ''
  switch (screen.id) {
    case 'intro': return wrap.kicker
    case 'total': return `${wrap.year.earned} ${plural(year.total, T.plurals.achievements, lang)}`
    case 'split': return wrap.year.where
    case 'goty-achievements': return `${wrap.games.byAchievements}: ${view.byAchievements?.game.title ?? ''}`
    case 'goty-hours': return `${wrap.games.byHours}: ${view.byHours?.game.title ?? ''}`
    case 'finished': return `${wrap.games.finished}: ${plural(view.finished.length, wrap.plurals.games100, lang)}`
    case 'months': return `${wrap.rhythm.bestDay}: ${plural(year.bestDay?.n ?? 0, T.plurals.achievements, lang)}`
    case 'streak': return `${wrap.rhythm.streak}: ${plural(year.streak?.days ?? 0, T.plurals.days, lang)}`
    case 'hours': return wrap.rhythm.when
    case 'ends': return wrap.rhythm.firstLast
    case 'rarest': return wrap.rhythm.rarest
    case 'chapter': return `${wrap.platforms.chapter}: ${platform}`
    case 'platform-finished': return `${fill(wrap.games.finishedOn, { platform })}: ${plural(view.finished.filter((g) => g.source === screen.source).length, wrap.plurals.games100, lang)}`
    case 'ra-top': return `${platform}: ${wrap.platforms.most}`
    case 'ra-modes': return `${platform}: ${wrap.platforms.modes}`
    case 'ra-valuable': return `${platform}: ${wrap.platforms.valuable}`
    case 'ra-ratio': return `${platform}: ${wrap.platforms.ratio}`
    case 'ra-consoles': return `${platform}: ${wrap.platforms.consoles}`
    case 'played': return `${platform}: ${wrap.platforms.played}`
    case 'steam-figures': return `${platform}: ${wrap.platforms.steamNumbers}`
    case 'steam-rare': return `${platform}: ${wrap.platforms.rarity}`
    case 'psn-grades': return `${platform}: ${wrap.platforms.grades}`
    case 'psn-consoles': return `${platform}: ${wrap.platforms.console}`
    case 'xbox': return wrap.platforms.xboxTitle
    case 'place': return wrap.place.kicker
    case 'points': return `${wrap.place.pointsKicker}: ${snapshot.points.total.toLocaleString(lang)}`
    case 'archetype': return `${wrap.archetype.kicker}: ${wrap.archetype.names[view.archetype]}`
    case 'end': return fill(wrap.end.title, { year: snapshot.year + 1 })
  }
}
