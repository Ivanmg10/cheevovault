'use client'

import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import { fill } from '@/utils/wrapText'
import { hoursOf, playTotals } from '@/utils/wrapYear'
import type { GameSource } from '@/types/game'
import type { WrapView } from '@/utils/wrapView'
import WrapTopGames, { type WrapTopRow } from '../wrap-top-games/WrapTopGames'

/** Steam's, PlayStation's and RetroAchievements' "Most played": the games with hours, most first, and the hours and games of the platform in the title. None when fewer than three games have hours. */
export default function WrapPlayed({ view, source }: { view: WrapView; source: GameSource }) {
  const { T, lang } = useLanguage()
  const games = view.played[source] ?? []
  if (!games.length) return null
  const hoursText = (minutes: number) => fill(T.wrap.hoursShort, { n: hoursOf(minutes).toLocaleString(lang) })
  const totals = playTotals(view.snapshot.games, source)
  const topMinutes = games[0].minutes || 1
  const rows: WrapTopRow[] = games.map((game) => ({
    game,
    value: hoursText(game.minutes ?? 0),
    share: (game.minutes ?? 0) / topMinutes,
    sub: fill(T.wrap.platforms.playedSub, { achievements: plural(game.unlocks, T.plurals.achievements, lang) }),
  }))
  return <WrapTopGames source={source} kicker={T.wrap.platforms.played} title={fill(T.wrap.platforms.playedTitle, { hours: hoursText(totals.minutes), games: plural(totals.games, T.plurals.games, lang) })} rows={rows} />
}
