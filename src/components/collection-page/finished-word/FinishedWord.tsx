'use client'

import { useLanguage } from '@/context/LanguageContext'
import type { LatestPerfect } from '@/utils/perfectGames'

/** How a game was finished, in a word and its colour: hardcore (RA), platinum (PlayStation) or 100%. */
export default function FinishedWord({ game, className = '' }: { game: Pick<LatestPerfect, 'hardcore' | 'platinum'>; className?: string }) {
  const { T } = useLanguage()
  const [text, tone] = game.hardcore
    ? [T.achievement.hardcore, 'text-hardcore']
    : game.platinum
      ? [T.psn.platinum, 'text-platinum']
      : [T.cards.perfectWord, 'text-text-secondary']
  return <span className={`font-semibold ${tone} ${className}`}>{text}</span>
}
