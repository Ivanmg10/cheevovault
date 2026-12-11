'use client'

import { useLanguage } from '@/context/LanguageContext'
import type { hardestOf } from '@/utils/collectionCharts'
import { formatRarity } from '@/utils/steamFeed'
import CollectionChart from '../collection-chart/CollectionChart'
import Facts from '@/components/ui/Facts'
import CollectionRows from '../collection-rows/CollectionRows'
import CollectionTip from '../collection-tip/CollectionTip'
import CollectionTipPlatform from '../collection-tip-platform/CollectionTipPlatform'

/**
 * "The hardest you have finished": the games ordered by the Vault Points' own difficulty (`score_games.hardness`: how
 * much rarer the game's hardest achievement is than its most common one), so a trophy %, a Steam global % and an RA share
 * compare. The bar follows it, scaled to the hardest; each row shows the real share of players (a PlayStation game's
 * platinum when it has one, the rarest earned achievement's otherwise). The note says how many finished games have it.
 */
/** How many times rarer, from the hardness (a power of ten): one decimal under ten, whole above. */
const timesRarer = (hardness: number, lang: string) => {
  const n = 10 ** hardness
  return n.toLocaleString(lang, { maximumFractionDigits: n >= 10 ? 0 : 1 })
}

export default function CollectionHardest({ hardest, loading, error, onRetry }: { hardest: ReturnType<typeof hardestOf>; loading: boolean; error: boolean; onRetry: () => void }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.charts.hardest
  const share = (rarity: number) => `${formatRarity(rarity, lang)}%`
  const top = hardest.list[0]
  const scale = top?.hardness ?? 1

  return (
    <CollectionChart
      title={t.title}
      figure={top ? share(top.rarity) : T.collectionPage.pace.noneYet}
      sub={top ? (top.platinum ? t.platinum : t.rarest).replace('{game}', top.game.title) : undefined}
      line={t.line}
      note={t.note.replace('{n}', String(hardest.of)).replace('{total}', String(hardest.count))}
      loading={loading}
      error={error}
      onRetry={onRetry}
      calculating={!top && !loading && !error && hardest.count > 0 ? t.calculating : undefined}
      empty={top || hardest.count > 0 ? undefined : t.empty}
    >
      <CollectionRows
        label={t.aria.replace('{list}', hardest.list.map((r) => `${r.game.title}: ${share(r.rarity)}`).join(', '))}
        rows={hardest.list.map((r) => ({
          key: r.game.key,
          label: r.game.title,
          share: r.hardness / scale,
          value: share(r.rarity),
          tone: r.game.source,
          name: `${r.game.title}: ${share(r.rarity)}`,
          tip: (
            <CollectionTip title={r.game.title} lead={<Facts items={[share(r.rarity), r.platinum && T.psn.platinum]} />}>
              <span className="text-text-secondary">{t.times.replace('{n}', timesRarer(r.hardness, lang))}</span>
              <CollectionTipPlatform source={r.game.source} />
            </CollectionTip>
          ),
        }))}
      />
    </CollectionChart>
  )
}
