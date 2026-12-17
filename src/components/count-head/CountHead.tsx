'use client'

import type { ElementType } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import Facts from '@/components/ui/Facts'
import Kicker from '@/components/ui/Kicker'

export default function CountHead({ label, count, tone = 'muted', as = 'h3', id }: {
  label: string
  count: number
  tone?: 'muted' | 'danger'
  as?: ElementType
  id?: string
}) {
  const { lang } = useLanguage()
  return (
    <Kicker as={as} id={id} size="sm" tone={tone}>
      <Facts items={[label, <span key="count" className="text-text-main tabular-nums">{count.toLocaleString(lang)}</span>]} />
    </Kicker>
  )
}
