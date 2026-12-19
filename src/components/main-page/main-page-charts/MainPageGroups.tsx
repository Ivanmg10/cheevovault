'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { IconPlus, IconFolder } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import type { useGroups } from '@/hooks/useGroups'
import type { GameGroup } from '@/types/types'
import type { GameCandidate } from '@/utils/gameCandidates'
import { addGamesToGroup } from '@/utils/apiCallsUtils'
import LazyWhenOpened from '@/components/lazy-when-opened/LazyWhenOpened'
import { SkeletonRow } from '@/components/ui/SkeletonList'
import { relativeTime } from '@/utils/dates'
import { kickerClass } from '@/components/ui/Kicker'
import Facts from '@/components/ui/Facts'
import { plural } from '@/utils/utils'
import EmptyState from '@/components/empty-state/EmptyState'
import GroupIcon from '@/components/groups/group-icon/GroupIcon'
import GroupProgressBar from '@/components/groups/group-progress-bar/GroupProgressBar'
import MainPageGroupsRow from './main-page-groups-row/MainPageGroupsRow'
import { notify } from '@/lib/notify'
import IconButton from '@/components/ui/IconButton'
import DropSlot from '@/components/ui/DropSlot'
import { GROUPS_PER_USER_MAX } from '@/utils/groupValidation'
import Button from '@/components/ui/Button'

// Downloaded the first time it is opened, not with the page.
const GroupModal = dynamic(() => import('@/components/groups/GroupModal'), { loading: () => null })

/**
 * The user's groups as a list, with creating one at hand (deleting is on the
 * group's page). Given `onSelect`, a row picks which group is shown in full
 * beside it (the Groups section) instead of opening it, and every group is
 * listed; without it, rows open their group and the list stops at four.
 * The groups come from the caller, so the section asks for them once.
 */
export default function MainPageGroups({
  groups,
  isLoading,
  createGroup,
  selectedId,
  onSelect,
  onCreated,
}: {
  groups: GameGroup[]
  isLoading: boolean
  createGroup: ReturnType<typeof useGroups>['createGroup']
  selectedId?: number | null
  onCreated?: (id: number) => void
  onSelect?: (id: number) => void
}) {
  const { T, lang } = useLanguage()
  const [modalOpen, setModalOpen] = useState(false)

  async function handleCreate(data: {
    title: string
    description: string
    icon: string
    is_public: boolean
    initialGames?: GameCandidate[]
  }) {
    const group = await createGroup({
      title: data.title,
      description: data.description || undefined,
      icon: data.icon || undefined,
      is_public: data.is_public,
    })

    const failed = data.initialGames?.length ? await addGamesToGroup(group.id, data.initialGames) : []
    if (failed.length) notify.error(T.toast.someGamesFailed)
    else notify.success(T.toast.groupCreated)
    onCreated?.(group.id)
  }

  return (
    <div className="flex flex-col gap-3 flex-1">
      <div className="flex items-center justify-between">
        <Link
          href="/groups"
          className={`${kickerClass()} relative tap-target focus-ring hover:text-text-main transition-colors`}
        >
          {T.groups.title}
        </Link>
        {!isLoading && groups.length < GROUPS_PER_USER_MAX && (
          <IconButton size="sm" onClick={() => setModalOpen(true)} aria-label={T.groups.newGroup}>
            <IconPlus size={16} aria-hidden="true" />
          </IconButton>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <SkeletonRow key={i} icon="w-9 h-9" className="p-2 gap-2.5" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-1 py-4">
          <EmptyState
            icon={<IconFolder className="w-6 h-6" aria-hidden="true" />}
            title={T.groups.noGroups}
            subtitle={T.groups.noGroupsSub}
            size="compact"
          />
          <Button
            onClick={() => setModalOpen(true)}
            size="sm" className="mt-1"
          >
            {T.groups.newGroup}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 flex-1">
          {(onSelect ? groups : groups.slice(0, 4)).map((group) => (
            <MainPageGroupsRow
              key={group.id}
              href={`/groups/${group.id}`}
              onSelect={onSelect && (() => onSelect(group.id))}
              selected={selectedId === group.id}
            >
              <GroupIcon group={group} />
              <div className="flex flex-col min-w-0 flex-1 gap-1">
                <span className="text-xs font-semibold truncate group-hover/link:text-accent transition-colors">
                  {group.title}
                </span>
                <span className="text-[10px] text-text-secondary truncate">
                  <Facts items={[plural(group.game_count, T.plurals.games, lang), relativeTime(group.updated_at, lang)]} />
                </span>
                <GroupProgressBar earned={group.total_awarded} total={group.total_possible} label={group.title} />
              </div>
            </MainPageGroupsRow>
          ))}
          {!onSelect && groups.length > 4 ? (
            <Link
              href="/groups"
              className="flex items-center gap-2.5 bg-bg-main rounded-box p-2 hover:bg-ink/5 transition-colors focus-ring"
            >
              <div className="w-9 h-9 rounded-box bg-bg-card flex items-center justify-center shrink-0">
                <IconFolder className="w-4 h-4 text-text-secondary" aria-hidden />
              </div>
              <span className="text-xs text-text-secondary hover:text-text-main transition-colors">
                {T.cards.moreMatches.replace('{n}', (groups.length - 4).toLocaleString(lang))} →
              </span>
            </Link>
          ) : groups.length < GROUPS_PER_USER_MAX && (
            <DropSlot label={T.groups.newGroup} onClick={() => setModalOpen(true)} className="p-2">
              <IconPlus size={16} aria-hidden="true" />
              <span className="text-xs">{T.groups.newGroup}</span>
            </DropSlot>
          )}
        </div>
      )}

      <LazyWhenOpened open={modalOpen}>
        <GroupModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSave={handleCreate}
        />
      </LazyWhenOpened>
    </div>
  )
}
