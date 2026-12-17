'use client'

import { memo } from 'react'
import type { RevealControl } from '@/types/achievementTable'
import { useLanguage } from '@/context/LanguageContext'
import { formatDate } from '@/utils/dates'
import { xboxCompareItem } from '@/utils/gameCompare'
import { useXboxDetailOptions } from '@/hooks/useDetailOptions'
import BadgeGrid, { type BadgeGridOverrides } from '@/components/badge-grid/BadgeGrid'
import BadgeRarity from '@/components/badge-grid/badge-tip-parts/BadgeRarity'
import BadgeEarnedChip from '@/components/badge-grid/badge-tip-parts/BadgeEarnedChip'
import BadgeGridDetail from '@/components/badge-grid/badge-grid-detail/BadgeGridDetail'
import { useRevealed } from '@/hooks/useRevealed'
import { useXboxRevealSecrets } from '@/hooks/useXboxRevealSecrets'
import { useAchievementPins, XBOX_PINS } from '@/hooks/useAchievementPins'
import type { XboxAchievement } from '@/types/xbox'

/**
 * An Xbox game's achievements in the shared badge grid: earned ones ringed, the gamerscore in the accessible
 * name and the tooltip. Secret ones keep their secret until earned, or until the viewer asks.
 */
export const XboxAchievementGrid = memo(function XboxAchievementGrid({
  gameId,
  gameTitle,
  achievements,
  badgeSize = 48,
  grid,
  reveal: tableReveal,
  limit,
}: {
  /** The game's numeric id, for the links. */
  gameId: number
  /** For the pinned card. */
  gameTitle: string
  achievements: XboxAchievement[]
  badgeSize?: 40 | 48 | 56
  reveal?: RevealControl<XboxAchievement>
  grid?: BadgeGridOverrides<XboxAchievement>
  /** Show only this many until asked for the rest. */
  limit?: number
}) {
  const { T, lang } = useLanguage()
  const { pins } = useAchievementPins(XBOX_PINS, grid ? null : gameId, gameTitle)
  const options = useXboxDetailOptions()
  const localReveal = useRevealed(useXboxRevealSecrets()[0], XBOX_PINS.idOf)

  return (
    <BadgeGrid<XboxAchievement>
      items={achievements}
      keyOf={(a) => a.id}
      detail={(a, shown, onClose) => (
        <BadgeGridDetail item={a} shown={shown} source="xbox" gameId={gameId} gameTitle={gameTitle} toRow={xboxCompareItem} pins={pins} options={options} onClose={onClose} />
      )}
      badgeSize={badgeSize}
      onSelect={grid?.onSelect}
      anchor={grid?.anchor}
      highlighted={grid?.highlighted}
      figure={grid?.figure}
      sections={grid?.sections}
      limit={limit}
      name={(a, concealed) => (concealed ? T.xbox.secretAchievement : a.name)}
      label={(a, name) => `${name} — ${a.gamerscore} G, ${a.unlocked ? T.xbox.earned : T.xbox.locked}`}
      earned={(a) => a.unlocked}
      ring={(a) => (a.unlocked ? 'ring-success' : undefined)}
      icon={(a) => a.iconUrl || null}
      secret={(a) => a.secret && !a.unlocked}
      reveal={{ ...(tableReveal ?? localReveal), labels: { reveal: T.xbox.revealAchievement, conceal: T.xbox.concealAchievement } }}
      tip={(a, concealed) => ({
        description: concealed ? T.xbox.secretAchievementDesc : a.description,
        chips: (
          <>
            <span className="text-xs font-semibold text-success">{a.gamerscore} G</span>
            <BadgeRarity pct={a.rarity} />
            <BadgeEarnedChip earned={a.unlocked} label={T.xbox.earned} className="bg-success/20 text-success" />
          </>
        ),
        date: a.unlockedAt ? formatDate(a.unlockedAt, lang) : null,
      })}
    />
  )
})
