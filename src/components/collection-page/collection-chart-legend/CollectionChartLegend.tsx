import type { GameSource } from '@/types/game'
import { PLATFORM_NAME } from '@/utils/gameRef'

export const SWATCH: Record<GameSource, string> = { ra: 'bg-chart-2', steam: 'bg-steam', psn: 'bg-psn', xbox: 'bg-xbox' }

/** What each platform's colour stands for in a chart that compares them: a dot and the name, only for the platforms drawn. */
export default function CollectionChartLegend({ sources }: { sources: GameSource[] }) {
  return (
    <ul aria-hidden="true" className="flex flex-wrap gap-x-3 gap-y-1">
      {sources.map((source) => (
        <li key={source} className="flex items-center gap-1.5 text-[0.6875rem] text-text-secondary">
          <span className={`size-2 rounded-full ${SWATCH[source]}`} />
          {PLATFORM_NAME[source]}
        </li>
      ))}
    </ul>
  )
}
