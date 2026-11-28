'use client'

import { useLanguage } from '@/context/LanguageContext'
import { plural } from '@/utils/utils'
import type { consolesOf } from '@/utils/collectionCharts'
import { CountUp } from '@/components/ui/CountUp'
import CollectionChart from '../collection-chart/CollectionChart'
import CollectionRows from '../collection-rows/CollectionRows'
import CollectionTip from '../collection-tip/CollectionTip'
import CollectionTipGames from '../collection-tip-games/CollectionTipGames'

/** "By console": games at 100 % per console, a bar each in the colour of the platform it is read from. */
export default function CollectionConsoles({ consoles }: { consoles: ReturnType<typeof consolesOf> }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.charts.consoles
  const { rows } = consoles
  const max = Math.max(1, ...rows.map((r) => r.count))
  const named = rows.map((r) => ({ ...r, name: r.name || t.others }))

  return (
    <CollectionChart
      title={t.title}
      figure={rows.length ? <CountUp value={consoles.consoles} locale={lang} /> : T.collectionPage.pace.noneYet}
      sub={rows.length ? plural(consoles.consoles, t.sub, lang) : undefined}
      line={t.line}
      note={t.note}
      empty={rows.length ? undefined : t.empty}
    >
      <CollectionRows
        label={t.aria.replace('{list}', named.map((r) => `${r.name}: ${r.count}`).join(', '))}
        rows={named.map((r) => ({
          key: `${r.source}:${r.name}`,
          label: r.name,
          share: r.count / max,
          value: r.count.toLocaleString(lang),
          tone: r.source ?? 'muted',
          name: `${r.name}: ${r.count}`,
          tip: (
            <CollectionTip title={r.name} lead={plural(r.count, T.plurals.games, lang)}>
              <CollectionTipGames games={r.games} />
            </CollectionTip>
          ),
        }))}
      />
    </CollectionChart>
  )
}
