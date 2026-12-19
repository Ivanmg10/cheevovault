'use client'

import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable'
import { useLanguage } from '@/context/LanguageContext'
import { usePinnedGames } from '@/context/PinnedGamesContext'
import { useSectionScroll } from '@/hooks/useSectionScroll'
import { RememberedHeight } from '@/components/ui/RememberedHeight'
import ViewEntrance from '@/components/view-entrance/ViewEntrance'
import PinnedGameRow from './pinned-game-row/PinnedGameRow'
import PinGameCard from './pin-game-card/PinGameCard'
import SteamPinnedGameRow from './steam-pinned-game-row/SteamPinnedGameRow'
import PsnPinnedGameRow from './psn-pinned-game-row/PsnPinnedGameRow'
import XboxPinnedGameRow from './xbox-pinned-game-row/XboxPinnedGameRow'
import { gameKey, GameRef } from '@/utils/gameRef'
import { notify } from '@/lib/notify'
import { GameRowSkeleton } from '@/components/ui/GameRowSkeleton'
import { SectionFallback } from '@/components/ui/SectionFallback'

const GRID = 'grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3'

export function PinnedGamesSkeleton() {
  return (
    <RememberedHeight id="pinned-games" loading>
      <div className={GRID}>
        <GameRowSkeleton />
        <GameRowSkeleton />
      </div>
    </RememberedHeight>
  )
}

export default function MainPagePinnedGames() {
  const { T, lang } = useLanguage()
  const { pins, isLoading, error, retry, reorder } = usePinnedGames()
  const [localPins, setLocalPins] = useState<GameRef[] | null>(null)
  // Keys, not ids: an RA game and a Steam app can share an id.
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  const { ref, scrollToTop } = useSectionScroll<HTMLElement>()
  const displayPins = localPins ?? pins
  const keys = displayPins.map((p) => gameKey(p.source, p.id))

  function toggleExpand(key: string) {
    setExpandedKey((current) => (current === key ? null : key))
    scrollToTop()
  }

  function renderRow(pin: GameRef, isOpen: boolean) {
    const key = gameKey(pin.source, pin.id)
    const onToggle = () => toggleExpand(key)
    if (pin.source === 'psn') return <PsnPinnedGameRow key={key} gameId={pin.id} isOpen={isOpen} onToggle={onToggle} />
    if (pin.source === 'xbox') return <XboxPinnedGameRow key={key} gameId={pin.id} isOpen={isOpen} onToggle={onToggle} />
    return pin.source === 'steam' ? (
      <SteamPinnedGameRow key={key} appId={pin.id} isOpen={isOpen} onToggle={onToggle} />
    ) : (
      <PinnedGameRow key={key} gameId={pin.id} isOpen={isOpen} onToggle={onToggle} />
    )
  }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = keys.indexOf(String(active.id))
    const newIndex = keys.indexOf(String(over.id))
    const next = arrayMove(displayPins, oldIndex, newIndex)
    setLocalPins(next)
    try {
      await reorder(next)
    } catch {
      notify.error(T.toast.orderFailed)
    } finally {
      setLocalPins(null)
    }
  }

  return (
    // The tabs stick below lg. On short screens only the tabs stay at the top.
    <section
      ref={ref}
      aria-labelledby="pinned-games-title"
      className="flex flex-col gap-4 scroll-mt-29 sm:max-lg:any-pointer-coarse:scroll-mt-31 lg:scroll-mt-16 short:scroll-mt-13 sm:max-lg:any-pointer-coarse:short:scroll-mt-15 lg:short:scroll-mt-0"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="pinned-games-title" className="text-xl font-bold">{T.pinnedGames.title}</h3>
        {pins.length > 0 && <span className="text-xs text-text-secondary tabular-nums">{pins.length.toLocaleString(lang)}</span>}
      </div>
      {error && !isLoading && pins.length === 0 ? (
        <SectionFallback error onRefresh={retry}>
          <div className="min-h-20" />
        </SectionFallback>
      ) : isLoading ? (
        <PinnedGamesSkeleton />
      ) : expandedKey !== null && displayPins.some((p) => gameKey(p.source, p.id) === expandedKey) ? (
        renderRow(displayPins.find((p) => gameKey(p.source, p.id) === expandedKey)!, true)
      ) : (
        <RememberedHeight id="pinned-games" loading={false}>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={keys} strategy={rectSortingStrategy}>
              <div className={GRID}>
                {displayPins.map((pin, i) => (
                  <ViewEntrance key={gameKey(pin.source, pin.id)} kind="tile" index={i}>
                    {renderRow(pin, false)}
                  </ViewEntrance>
                ))}
                <ViewEntrance kind="tile" index={displayPins.length} className="flex">
                  <PinGameCard />
                </ViewEntrance>
              </div>
            </SortableContext>
          </DndContext>
        </RememberedHeight>
      )}
    </section>
  )
}
