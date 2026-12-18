'use client'

import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { gameHref, PLATFORM_NAME } from '@/utils/gameRef'
import type { ShowcaseItem } from '@/utils/showcase'
import { formatDate } from '@/utils/dates'
import PlatformLogo from '@/components/platform-logo/PlatformLogo'
import Facts from '@/components/ui/Facts'

export default function ShowcaseDetail({ item, subject }: { item: ShowcaseItem, subject?: string | null }) {
  const { lang } = useLanguage()
  const gameLink = (
    <Link
      href={gameHref(item.source, item.gameId, subject)}
      className="flex items-center gap-1 min-w-0 hover:text-text-main hover:underline rounded focus-ring"
    >
      <PlatformLogo source={item.source} size={10} label={PLATFORM_NAME[item.source]} />
      <span className="truncate">{item.gameTitle}</span>
    </Link>
  )

  return (
    <div aria-live="polite" className="flex flex-wrap items-baseline gap-x-4 gap-y-2 min-h-11 [overflow-wrap:anywhere]">
      <span className="font-display italic font-extrabold text-2xl leading-none">{item.title}</span>
      {item.description && <span className="text-sm text-text-secondary">{item.description}</span>}
      <div className="sm:ml-auto flex items-center min-w-0 max-w-full text-xs text-text-secondary">
        <Facts items={[gameLink, formatDate(item.earnedAt, lang)]} />
      </div>
    </div>
  )
}
