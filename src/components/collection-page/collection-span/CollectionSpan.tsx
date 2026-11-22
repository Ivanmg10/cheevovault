'use client'

import { useLanguage } from '@/context/LanguageContext'
import { formatDay } from '@/utils/dates'
import { plural } from '@/utils/utils'
import { spanSummary, type Span } from '@/utils/collectionStats'
import Figure from '@/components/ui/Figure'
import SectionHead from '@/components/ui/SectionHead'
import { SectionFallback } from '@/components/ui/SectionFallback'

// One figure under another: the mark between figures is for a row.
const STACKED = 'flex flex-col gap-3 [&_[data-figure-mark]]:hidden'

/**
 * "From the first achievement to the last": how long the games took, the fastest, the one that took longest and the
 * usual in the middle, for the games whose first achievement day is known (the score keeps it, `useCollectionFirsts`).
 * It keeps its room while that is read, and a read that failed offers to ask again.
 */
export default function CollectionSpan({ spans, total, isLoading, error, onRetry }: { spans: Span[]; total: number; isLoading: boolean; error: boolean; onRetry: () => void }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.span
  const summary = spanSummary(spans)
  const days = (n: number) => plural(n, T.plurals.days, lang)
  const none = T.collectionPage.pace.noneYet
  const range = (s: Span) => `${s.game.title}, ${t.fromTo.replace('{from}', formatDay(s.from, lang)).replace('{to}', formatDay(s.to, lang))}`

  const rows: [string, string, string | undefined][] = summary
    ? [
        [t.fastest, days(summary.fastest.days), range(summary.fastest)],
        [t.slowest, days(summary.slowest.days), range(summary.slowest)],
        [t.typical, days(summary.median), t.typicalSub],
      ]
    : [t.fastest, t.slowest, t.typical].map((label) => [label, none, undefined])

  return (
    <div className="flex flex-col gap-3">
      <SectionHead title={t.title} size="md" />
      <SectionFallback error={error} onRefresh={onRetry}>
        <div className={STACKED} aria-busy={isLoading || undefined}>
          {rows.map(([label, value, sub]) => (
            <Figure key={label} label={label} value={value} sub={sub} loading={isLoading} />
          ))}
        </div>
        {!isLoading && <p className="text-xs text-text-secondary leading-snug">{summary ? t.note.replace('{n}', String(spans.length)).replace('{total}', String(total)) : t.empty}</p>}
      </SectionFallback>
    </div>
  )
}
