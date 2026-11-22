'use client'

import Facts from '@/components/ui/Facts'
import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import { fill, spanText } from '@/utils/wrapText'
import type { WrapView } from '@/utils/wrapView'
import WrapTopGames, { type WrapTopRow } from '../wrap-top-games/WrapTopGames'

/** RetroAchievements' "Most achievements": its games with the most of the year, each with the days it took and its console. Needs two games to be a list. */
export default function WrapRaTop({ view }: { view: WrapView }) {
  const { T, lang } = useLanguage()
  const top = view.raTop
  if (top.length < 2) return null
  const rows: WrapTopRow[] = top.map(({ game, span }) => ({
    game,
    value: game.unlocks.toLocaleString(lang),
    share: game.unlocks / (top[0].game.unlocks || 1),
    sub: <Facts items={[span && plural(span.days, T.plurals.days, lang), span && spanText(span.from, span.to, T.wrap, lang), game.console]} />,
  }))
  return <WrapTopGames source="ra" kicker={T.wrap.platforms.most} title={fill(T.wrap.platforms.upTo, { n: top[0].game.unlocks.toLocaleString(lang) })} rows={rows} />
}
