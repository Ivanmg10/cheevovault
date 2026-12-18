'use client'

import { useMemo } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import type { PsnTrophy, PsnTrophyGroup } from '@/types/psn'
import type { AchievementColumn } from '@/types/achievementTable'
import { useAchievementPins, PSN_PINS } from '@/hooks/useAchievementPins'
import { useRevealed } from '@/hooks/useRevealed'
import { usePsnRevealHidden } from '@/hooks/usePsnRevealHidden'
import { usePsnDetailOptions } from '@/hooks/useDetailOptions'
import { psnCompareItem } from '@/utils/gameCompare'
import { TROPHY_GRADE_COLOR } from '@/utils/psnTitles'
import { PsnTrophyGrid } from '@/components/psn/psn-trophy-grid/PsnTrophyGrid'
import AchievementTable from '@/components/achievement-table/AchievementTable'
import PsnTrophyGroupTabs from './psn-trophy-group-tabs/PsnTrophyGroupTabs'

/** A PSN game's trophies on the shared table: a grade column (a trophy's grade is what PSN is about), DLC tabs, and hidden trophies that can be revealed. */
export default function PsnGameInfoTable({
  trophies,
  groups = [],
  gameId,
  gameTitle,
}: {
  trophies: PsnTrophy[]
  groups?: PsnTrophyGroup[]
  gameId: number
  gameTitle: string
}) {
  const { T } = useLanguage()
  const { pins } = useAchievementPins(PSN_PINS, gameId, gameTitle)
  const reveal = useRevealed(usePsnRevealHidden()[0], PSN_PINS.idOf)
  const inOrder = useMemo(() => [...trophies].sort((a, b) => a.id - b.id), [trophies])
  const gradeChip = (t: PsnTrophy) => <span className={`font-semibold ${TROPHY_GRADE_COLOR[t.type]}`}>{T.psn[t.type]}</span>
  const grade: AchievementColumn<PsnTrophy> = {
    key: 'grade',
    label: T.psn.grade,
    align: 'center',
    width: 'w-24',
    cell: ({ item }) => <span className={`font-bold ${TROPHY_GRADE_COLOR[item.type]}`}>{T.psn[item.type]}</span>,
    card: ({ item }) => gradeChip(item),
  }
  const detail = usePsnDetailOptions(groups, gameTitle)

  return (
    <AchievementTable
      source="psn"
      gameId={gameId}
      gameTitle={gameTitle}
      items={inOrder}
      toRow={psnCompareItem}
      texts={{
        label: T.psn.trophies,
        name: T.psn.trophy,
        search: T.psn.searchTrophies,
        none: T.psn.noTrophies,
        earned: T.psn.earned,
        locked: T.psn.locked,
        secret: T.psn.hiddenTrophy,
        secretText: T.psn.hiddenTrophyDesc,
        reveal: T.psn.revealTrophy,
        conceal: T.psn.concealTrophy,
        revealAll: T.psn.showHiddenTrophies,
        concealAll: T.psn.hideHiddenTrophies,
      }}
      pins={pins}
      mosaic={(grid) => (
        <PsnTrophyGrid trophies={grid.items} gameId={gameId} gameTitle={gameTitle} groups={groups} reveal={reveal} badgeSize={56} grid={grid} />
      )}
      reveal={reveal}
      columns={[grade]}
      scopes={
        groups.length > 1
          ? {
              of: (t) => t.groupId,
              tabs: (scope, onSelect, panelId) => <PsnTrophyGroupTabs groups={groups} selected={scope} onSelect={onSelect} panelId={panelId} gameTitle={gameTitle} />,
            }
          : undefined
      }
      detail={detail}
    />
  )
}
