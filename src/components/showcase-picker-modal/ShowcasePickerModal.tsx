'use client'

import { useMemo, useState } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { useActivityHeatmapYear } from '@/context/ActivityHeatmapYearContext'
import { useOwnShowcase } from '@/context/ShowcaseContext'
import { useProfileLibrary } from '@/hooks/useProfileLibrary'
import { useWhenChanged } from '@/hooks/useWhenChanged'
import { useStepFocus } from '@/hooks/useStepFocus'
import { gameKey, GAME_SOURCES } from '@/utils/gameRef'
import type { LibraryGame } from '@/utils/library'
import { SHOWCASE_MAX, showcaseKey, type ShowcaseEntry, type ShowcaseItem } from '@/utils/showcase'
import ShowcasePickerModalGames from './showcase-picker-modal-games/ShowcasePickerModalGames'
import ShowcasePickerModalFilters, { type ShowcasePlatform } from './showcase-picker-modal-filters/ShowcasePickerModalFilters'
import ShowcasePickerModalDetail from './showcase-picker-modal-detail/ShowcasePickerModalDetail'
import ShowcasePickerModalSlots from './showcase-picker-modal-slots/ShowcasePickerModalSlots'
import Button from '@/components/ui/Button'
import Facts from '@/components/ui/Facts'
import Modal from '@/components/ui/Modal'

const emptyDraft = () => Array<ShowcaseEntry | null>(SHOWCASE_MAX).fill(null)

/**
 * Picks achievements for the showcase. From `lg` two panes: the user's games with something earned (those played
 * this year first) as rows, and the chosen game's achievements, earned ones selectable and the rest greyed. Below
 * `lg`, the same as steps (games, then a game's achievements, with a way back). The footer draws the showcase's
 * places: what it holds, what is picked and what is left. The selection spans games, games holding selected
 * achievements stand out, and it goes into the showcase all at once, never more than fits.
 */
export default function ShowcasePickerModal({ isOpen, initialSlot, onClose }: { isOpen: boolean; initialSlot?: number; onClose: () => void }) {
  const { T, lang } = useLanguage()
  const showcase = useOwnShowcase()
  const { games, isLoading } = useProfileLibrary()
  const { achievements: year } = useActivityHeatmapYear()
  const [game, setGame] = useState<LibraryGame | null>(null)
  const [query, setQuery] = useState('')
  const [platform, setPlatform] = useState<ShowcasePlatform>('all')
  const [active, setActive] = useState(0)
  const [draft, setDraft] = useState(emptyDraft)
  // Keep the tray stable while optimistic writes change the shared shelf.
  const [saving, setSaving] = useState<(ShowcaseItem | null)[] | null>(null)
  const { detail, list } = useStepFocus(game?.key ?? null)

  // Opening starts it over; state, so while rendering.
  useWhenChanged([isOpen], () => {
    if (isOpen) {
      setGame(null)
      setQuery('')
      setPlatform('all')
      setDraft(emptyDraft())
      setActive(initialSlot ?? Math.max(0, showcase?.slots.indexOf(null) ?? -1))
      setSaving(null)
    }
  })

  // Games with something earned; the ones with an unlock this year first, latest first, then by name.
  const withEarned = useMemo(() => {
    const latest = new Map<string, string>()
    for (const a of year) {
      const k = gameKey(a.Source ?? 'ra', a.GameID)
      if ((latest.get(k) ?? '') < a.Date) latest.set(k, a.Date)
    }
    return games
      .filter((g) => g.pct > 0)
      .sort((a, b) => (latest.get(b.key) ?? '').localeCompare(latest.get(a.key) ?? '') || a.title.localeCompare(b.title))
  }, [games, year])

  const counts = useMemo(
    () => GAME_SOURCES.map((s) => [s, withEarned.filter((g) => g.source === s).length] as [typeof s, number]).filter(([, n]) => n > 0),
    [withEarned],
  )

  const cells = saving ?? showcase?.slots ?? []
  const changes = draft.flatMap((entry, slot) => entry ? [{ slot, entry }] : [])
  const free = cells.filter((item, slot) => !item && !draft[slot]).length
  const perGame = new Map<string, number>()
  for (const { entry } of changes) {
    const key = gameKey(entry.source, entry.gameId)
    perGame.set(key, (perGame.get(key) ?? 0) + 1)
  }

  function pickedSlot(entry: ShowcaseEntry) {
    return draft.findIndex((pick) => pick && showcaseKey(pick) === showcaseKey(entry))
  }

  function toggle(entry: ShowcaseEntry) {
    if (saving) return
    const slot = pickedSlot(entry)
    const next = [...draft]
    if (slot >= 0) next[slot] = null
    else next[active] = entry
    setDraft(next)
  }

  function select(slot: number) {
    if (saving) return
    setActive(slot)
    if (!cells[slot] && !draft[slot]) setGame(null)
  }

  async function save() {
    if (!showcase || !changes.length || saving) return
    setSaving(cells)
    await showcase.fill(changes)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen && !!showcase}
      onClose={onClose}
      size="xl"
      title={T.showcase.pickerTitle}
      hint={T.showcase.pickerHint}
      className="gap-4"
      toolbar={<ShowcasePickerModalFilters isLoading={isLoading} query={query} onQuery={setQuery} platform={platform} onPlatform={setPlatform} counts={counts} />}
      footer={
        <>
          <ShowcasePickerModalSlots cells={cells} draft={draft} active={active} onSelect={select} />
          <p role="status" className="text-xs text-text-secondary tabular-nums">
            <Facts
              items={[
                T.showcase.selected.replace('{n}', changes.length.toLocaleString(lang)),
                free > 0 ? T.showcase.slotsLeft.replace('{n}', free.toLocaleString(lang)) : T.showcase.noSlots,
              ]}
            />
          </p>
          <Button type="button" onClick={save} disabled={changes.length === 0 || saving !== null} className="shrink-0">
            {changes.some(({ slot }) => cells[slot]) ? T.showcase.saveChanges : T.showcase.addSelected}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:h-[max(16rem,calc(85dvh-19rem))]">
        <div ref={list} className={`${game ? 'hidden lg:flex' : 'flex'} flex-col gap-3 min-w-0 lg:min-h-0`}>
          <ShowcasePickerModalGames
            games={withEarned}
            isLoading={isLoading}
            query={query}
            platform={platform}
            selectedIn={(k) => perGame.get(k) ?? 0}
            openKey={game?.key}
            onOpen={setGame}
          />
        </div>
        <div className={`${game ? 'flex' : 'hidden lg:flex'} flex-col gap-3 min-w-0 lg:min-h-0 lg:pl-4 lg:shadow-hairline-l`}>
          <ShowcasePickerModalDetail
            game={game}
            isSelected={(e) => pickedSlot(e) >= 0}
            inShowcase={(e) => showcase?.has(e) ?? false}
            blocked={false}
            onToggle={toggle}
            onBack={() => setGame(null)}
            headingRef={detail}
          />
        </div>
      </div>
    </Modal>
  )
}
