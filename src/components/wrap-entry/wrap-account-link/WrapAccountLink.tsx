'use client'

import { useLanguage } from '@/context/LanguageContext'
import { useWrapAccountLink } from '@/hooks/useWrapAccountLink'
import { fill } from '@/utils/wrapText'
import Button from '@/components/ui/Button'

/** The way back to the player's wrap after the home's banner is gone (6 January): "Your 2026", beside the account's other actions. Nothing until the wrap is ready. */
export default function WrapAccountLink() {
  const { T } = useLanguage()
  const year = useWrapAccountLink()
  if (year === null) return null
  return (
    <Button href={`/wrap/${year}`} variant="secondary" size="sm">
      {fill(T.wrap.title, { year })}
    </Button>
  )
}
