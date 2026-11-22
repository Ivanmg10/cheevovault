'use client'

import { useLanguage } from '@/context/LanguageContext'
import { formatDay, formatMonth } from '@/utils/dates'
import { plural } from '@/utils/utils'
import type { Gap, MonthRun } from '@/utils/collectionStats'
import SectionHead from '@/components/ui/SectionHead'

/** One line of the card: a big figure in the display italic with its label, and what it is about under it. */
function GapLine({ value, label, sub }: { value: string; label: string; sub: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="flex items-baseline gap-2">
        <span className="font-display italic font-extrabold text-3xl leading-none pr-1 tabular-nums text-text-main">{value}</span>
        <span className="text-[0.8125rem] text-text-main">{label}</span>
      </p>
      <p className="text-xs text-text-secondary leading-snug">{sub}</p>
    </div>
  )
}

/** "Gaps and streaks": the longest time without a game at 100 %, the longest run of months with one and how many months have one at all. */
export default function CollectionGaps({ gap, run, months, since }: { gap: Gap | null; run: MonthRun | null; months: number; since: string | null }) {
  const { T, lang } = useLanguage()
  const t = T.collectionPage.gaps
  // A month inside a sentence is in lower case ("since march 2026"); formatMonth gives it as a heading.
  const month = (m: string) => formatMonth(m, lang).toLocaleLowerCase(lang)
  const n = (value: number) => value.toLocaleString(lang)

  return (
    <div className="flex flex-col gap-3 flex-1">
      <SectionHead title={t.title} size="md" />
      <div className="flex flex-col gap-4 flex-1 justify-between">
        <GapLine
          value={gap ? n(gap.days) : '0'}
          label={plural(gap?.days ?? 0, t.longest, lang)}
          sub={gap
            ? t.longestSub.replace('{from}', gap.from.game.title).replace('{fromDate}', formatDay(gap.from.day, lang)).replace('{to}', gap.to.game.title).replace('{toDate}', formatDay(gap.to.day, lang))
            : t.longestNone}
        />
        <GapLine
          value={run ? n(run.length) : '0'}
          label={plural(run?.length ?? 0, t.streak, lang)}
          sub={run ? t.streakSub.replace('{from}', month(run.from)).replace('{to}', month(run.to)) : t.streakNone}
        />
        <GapLine value={n(months)} label={plural(months, t.months, lang)} sub={since ? t.monthsSub.replace('{month}', month(since)) : T.collectionPage.calendar.none} />
      </div>
    </div>
  )
}
