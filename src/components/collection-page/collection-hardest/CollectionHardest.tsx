'use client'

import { useLanguage } from '@/context/LanguageContext'
import type { hardestOf } from '@/utils/collectionCharts'
import { formatRarity } from '@/utils/steamFeed'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionRows from '../collection-rows/CollectionRows'

// The bars say how many players have it, on a scale of up to a tenth of them: the rarer, the shorter.
const SCALE = 10

/**
 * "The hardest you have finished": the games whose hardest trophy the fewest players have, the rarest first. It is
 * the platinum's share when the game has one and the rarest earned trophy's otherwise, read from the PlayStation trophy
 * lists the app keeps (Steam and RetroAchievements keep nothing like it per game, and the note says so).
 */
export default function CollectionHardest({ hardest, loading, error, onRetry }: { hardest: ReturnType<typeof hardestOf>; loading: boolean; error: boolean; onRetry: () => void }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.charts.hardest
  const share = (rarity: number) => `${formatRarity(rarity, lang)}%`
  const top = hardest.list[0]
  const scale = Math.max(SCALE, ...hardest.list.map((r) => r.rarity))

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
      empty={top ? undefined : t.empty}
    >
      <CollectionRows
        label={t.aria.replace('{list}', hardest.list.map((r) => `${r.game.title}: ${share(r.rarity)}`).join(', '))}
        rows={hardest.list.map((r) => ({ key: r.game.key, label: r.game.title, share: r.rarity / scale, value: share(r.rarity), tone: r.game.source }))}
      />
    </CollectionChart>
  )
}
