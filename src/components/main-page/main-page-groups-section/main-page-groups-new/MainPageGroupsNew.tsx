'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { IconPlus } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import type { useGroups } from '@/hooks/useGroups'
import type { GameGroup } from '@/types/types'
import type { GameCandidate } from '@/utils/gameCandidates'
import { addGamesToGroup } from '@/utils/apiCallsUtils'
import LazyWhenOpened from '@/components/lazy-when-opened/LazyWhenOpened'
import { GROUPS_PER_USER_MAX } from '@/utils/groupValidation'
import { notify } from '@/lib/notify'
import Button from '@/components/ui/Button'

const GroupModal = dynamic(() => import('@/components/groups/GroupModal'), { loading: () => null })

export default function MainPageGroupsNew({ groups, createGroup, onCreated }: {
  groups: GameGroup[]
  createGroup: ReturnType<typeof useGroups>['createGroup']
  onCreated?: (id: number) => void
}) {
  const { T } = useLanguage()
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
    <>
      {groups.length < GROUPS_PER_USER_MAX && (
        <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
          <IconPlus size={16} aria-hidden="true" />
          {T.groups.newGroup}
        </Button>
      )}
      <LazyWhenOpened open={modalOpen}>
        <GroupModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSave={handleCreate} />
      </LazyWhenOpened>
    </>
  )
}
