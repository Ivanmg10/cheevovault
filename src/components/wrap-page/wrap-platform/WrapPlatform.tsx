'use client'

import Facts from '@/components/ui/Facts'
import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import { fill, spanText } from '@/utils/wrapText'
import { hoursOf, playTotals } from '@/utils/wrapYear'
import type { GameSource } from '@/types/game'
import type { WrapView } from '@/utils/wrapView'
import WrapChapter from '../wrap-chapter/WrapChapter'
import WrapPsnConsoles from '../wrap-psn-consoles/WrapPsnConsoles'
import WrapPsnGrades from '../wrap-psn-grades/WrapPsnGrades'
import WrapRaConsoles from '../wrap-ra-consoles/WrapRaConsoles'
import WrapRaModes from '../wrap-ra-modes/WrapRaModes'
import WrapRaValuable from '../wrap-ra-valuable/WrapRaValuable'
import WrapRaRatio from '../wrap-ra-ratio/WrapRaRatio'
import WrapRareList from '../wrap-rare-list/WrapRareList'
import WrapSteamFigures from '../wrap-steam-figures/WrapSteamFigures'
import WrapTopGames, { type WrapTopRow } from '../wrap-top-games/WrapTopGames'
import WrapXbox from '../wrap-xbox/WrapXbox'

/**
 * One platform's chapter of the page, in its own colour: the curtain, then what only happens there. RetroAchievements: most
 * achievements, hardcore or softcore, the most valuable, its consoles. Steam: most played, rarity. PlayStation: most
 * played, by grade, PS4 or PS5. Xbox only when the snapshot carries it (an admin's own). A block with no data is left out,
 * and a pair of narrow blocks with one missing takes the whole row.
 */
export default function WrapPlatform({ view, source, n, total }: { view: WrapView; source: GameSource; n: number; total: number }) {
  const { T, lang } = useLanguage()
  const { snapshot } = view
  const hoursText = (minutes: number) => fill(T.wrap.hoursShort, { n: hoursOf(minutes).toLocaleString(lang) })
  const chapter = (unlocks: number) => <WrapChapter view={view} source={source} n={n} total={total} unlocks={unlocks} />

  if (source === 'ra' && snapshot.ra) {
    const { ra } = snapshot
    const top = view.raTop
    const rows: WrapTopRow[] = top.map(({ game, span }) => ({
      game,
      value: game.unlocks.toLocaleString(lang),
      share: game.unlocks / (top[0].game.unlocks || 1),
      sub: <Facts items={[span && plural(span.days, T.plurals.days, lang), span && spanText(span.from, span.to, T.wrap, lang), game.console]} />,
    }))
    const pair = [ra.hardcore + ra.softcore > 0, Boolean(ra.mostValuable)]
    const alone = pair.filter(Boolean).length === 1
    return (
      <>
        {chapter(ra.unlocks)}
        {rows.length > 1 && <WrapTopGames source="ra" kicker={T.wrap.platforms.most} title={fill(T.wrap.platforms.upTo, { n: top[0].game.unlocks.toLocaleString(lang) })} rows={rows} />}
        <WrapRaModes ra={ra} wide={alone} />
        <WrapRaValuable ra={ra} wide={alone} />
        <WrapRaRatio ra={ra} />
        <WrapRaConsoles ra={ra} />
      </>
    )
  }

  if ((source === 'steam' && snapshot.steam) || (source === 'psn' && snapshot.psn)) {
    const games = view.played[source] ?? []
    const totals = playTotals(snapshot.games, source)
    const topMinutes = games[0]?.minutes || 1
    const rows: WrapTopRow[] = games.map((game) => ({
      game,
      value: hoursText(game.minutes ?? 0),
      share: (game.minutes ?? 0) / topMinutes,
      sub: fill(T.wrap.platforms.playedSub, { achievements: plural(game.unlocks, T.plurals.achievements, lang) }),
    }))
    const played = rows.length > 0 && (
      <WrapTopGames source={source} kicker={T.wrap.platforms.played} title={fill(T.wrap.platforms.playedTitle, { hours: hoursText(totals.minutes), games: plural(totals.games, T.plurals.games, lang) })} rows={rows} />
    )
    if (source === 'steam' && snapshot.steam) {
      return (
        <>
          {chapter(snapshot.steam.unlocks)}
          {played}
          <WrapSteamFigures steam={snapshot.steam} />
          <WrapRareList source="steam" rarest={snapshot.steam.rarest} />
        </>
      )
    }
    const psn = snapshot.psn!
    const alone = psn.grades.platinum + psn.grades.gold + psn.grades.silver + psn.grades.bronze <= 0 || psn.ps4.unlocks + psn.ps5.unlocks <= 0
    return (
      <>
        {chapter(psn.unlocks)}
        {played}
        <WrapPsnGrades psn={psn} wide={alone} />
        <WrapPsnConsoles psn={psn} wide={alone} />
      </>
    )
  }

  if (source === 'xbox' && snapshot.xbox) {
    return (
      <>
        {chapter(snapshot.xbox.unlocks)}
        <WrapXbox xbox={snapshot.xbox} />
      </>
    )
  }
  return null
}
