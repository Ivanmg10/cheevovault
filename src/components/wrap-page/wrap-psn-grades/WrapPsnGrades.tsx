'use client'

import Figure, { type FigureTone } from '@/components/ui/Figure'
import { useLanguage } from '@/context/LanguageContext'
import { fill } from '@/utils/wrapText'
import type { TrophyGrade } from '@/types/psn'
import type { WrapPsnBlock } from '@/types/wrap'
import WrapBlock from '../wrap-block/WrapBlock'

// Each grade's figure in a theme tone (so it reads in every theme); the grade's name beside it says it, never the colour alone.
const GRADES: { grade: TrophyGrade; tone: FigureTone }[] = [
  { grade: 'platinum', tone: 'platinum' },
  { grade: 'gold', tone: 'hardcore' },
  { grade: 'silver', tone: 'main' },
  { grade: 'bronze', tone: 'warning' },
]

/** "By grade": the year's trophies as platinum, gold, silver and bronze, the total in the title. */
export default function WrapPsnGrades({ psn, wide = false }: { psn: WrapPsnBlock; wide?: boolean }) {
  const { T, lang } = useLanguage()
  const total = Object.values(psn.grades).reduce((a, b) => a + b, 0)
  if (total <= 0) return null

  return (
    <WrapBlock source="psn" kicker={T.wrap.platforms.grades} wide={wide} title={fill(T.wrap.platforms.gradesTitle, { n: total.toLocaleString(lang) })}>
      <dl className="enter-rows grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">
        {GRADES.map(({ grade, tone }) => (
          <Figure key={grade} look="display" term label={T.psn[grade]} value={psn.grades[grade]} tone={tone} />
        ))}
      </dl>
    </WrapBlock>
  )
}
