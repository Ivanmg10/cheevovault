import { useCallback, useMemo, useRef } from 'react'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import { useLanguage } from '@/context/LanguageContext'
import { useSubject } from '@/context/SubjectContext'
import { notify } from '@/lib/notify'
import { withSubject } from '@/utils/withSubject'
import { SHOWCASE_MAX, showcaseKey, showcaseSlots, type ShowcaseEntry, type ShowcaseItem } from '@/utils/showcase'
import { useHiddenGames } from '@/context/HiddenGamesContext'

/**
 * The achievement showcase: up to five earned achievements, in the user's order.
 * The user's own (to add, take out and reorder), or on someone's public profile
 * theirs, to read. Every change is optimistic and goes back, saying so, if it
 * cannot be saved; adding to a full showcase says it is full instead.
 * Nothing is asked until `enabled` (ShowcaseProvider waits for a reader).
 */
const NONE: ShowcaseItem[] = []
// A shared answer is shared by reference: copied before it is kept.
const copied = (data: unknown) => (Array.isArray(data) ? [...(data as ShowcaseItem[])] : NONE)

async function deleteItem(item: ShowcaseItem) {
  const res = await fetch(`/api/showcase?id=${item.id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(`Failed to take out of the showcase (${res.status})`)
}

async function saveOrder(cells: (ShowcaseItem | null)[]) {
  const res = await fetch('/api/showcase', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slots: cells.map((c) => c && c.id > 0 ? c.id : null) }),
  })
  if (!res.ok) throw new Error(`Failed to save the showcase order (${res.status})`)
}

async function postEntry(entry: ShowcaseEntry, position?: number): Promise<ShowcaseItem | null> {
  const res = await fetch('/api/showcase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...entry, position }),
  })
  if (res.status === 409) return null
  if (!res.ok) throw new Error(`Failed to add to the showcase (${res.status})`)
  return await res.json()
}

export function useShowcase(enabled = true) {
  const { T } = useLanguage()
  const subject = useSubject()
  const { isHidden, isLoading: hiddenLoading } = useHiddenGames()
  const read = useRetryingRead(enabled ? withSubject('/api/showcase', subject) : null, { parse: copied })
  const items = read.data ?? NONE
  const { setData: setItems, refetch: retry } = read
  const tempId = useRef(-1)

  const has = useCallback((e: Pick<ShowcaseEntry, 'source' | 'gameId' | 'achievementKey'>) => items.some((i) => showcaseKey(i) === showcaseKey(e)), [items])

  /**
   * Adds several at once, in the order given and only as
   * many as fit; each is saved in turn, and one message says how it went.
   */
  const addMany = useCallback(
    async (entries: ShowcaseEntry[]) => {
      const fresh = entries.filter((e, i) => !items.some((it) => showcaseKey(it) === showcaseKey(e)) && entries.findIndex((x) => showcaseKey(x) === showcaseKey(e)) === i)
      if (fresh.length === 0) return
      if (items.length >= SHOWCASE_MAX) {
        notify.error(T.toast.showcaseFull)
        return
      }
      const free = showcaseSlots(items).flatMap((item, slot) => item ? [] : [slot])
      const temps = fresh.slice(0, free.length).map((entry, i) => ({ ...entry, id: tempId.current--, position: free[i] }))
      setItems((prev) => [...(prev ?? NONE), ...temps])
      let full = false
      let failed = false
      for (const [index, { id: tempKey }] of temps.entries()) {
        try {
          const saved = await postEntry(fresh[index])
          if (!saved) {
            full = true
            setItems((prev) => (prev ?? NONE).filter((i) => i.id !== tempKey))
            continue
          }
          setItems((prev) => (prev ?? NONE).map((i) => (i.id === tempKey ? saved : i)))
        } catch (err) {
          console.error('[useShowcase] add', err)
          failed = true
          setItems((prev) => (prev ?? NONE).filter((i) => i.id !== tempKey))
        }
      }
      if (full) notify.error(T.toast.showcaseFull)
      else if (failed) notify.error(T.toast.showcaseFailed)
      else notify.success(T.toast.showcaseUpdated)
    },
    [items, T, setItems],
  )

  const add = useCallback((entry: ShowcaseEntry) => addMany([entry]), [addMany])

  const visible = useMemo(() => hiddenLoading ? [] : items.filter((item) => !isHidden(item.gameId, item.source))
    .sort((a, b) => a.position - b.position), [items, isHidden, hiddenLoading])
  // Places come from every row: a hidden game's achievement keeps its place, drawn as empty (hidden is a listing
  // preference); filling that place replaces it.
  const allSlots = useMemo(() => showcaseSlots([...items].sort((a, b) => a.position - b.position)), [items])
  const slots = useMemo(() => allSlots.map((item) => item && visible.includes(item) ? item : null), [allSlots, visible])

  const fill = useCallback(
    async (changes: { slot: number; entry: ShowcaseEntry }[]) => {
      if (!changes.length) return
      const edits = changes.map(({ slot, entry }) => ({
        slot, entry, previous: allSlots[slot], temp: { ...entry, id: tempId.current--, position: slot },
      }))
      const kept = items.filter((item) => !edits.some(({ previous }) => previous?.id === item.id))
      setItems([...kept, ...edits.map(({ temp }) => temp)])

      // A partial write cannot be undone locally. Read back what actually persisted.
      try {
        const saved = new Map<number, ShowcaseItem>()
        for (const { slot, entry, previous, temp } of edits) {
          if (previous && previous.id > 0) await deleteItem(previous)
          const row = await postEntry(entry, slot)
          if (!row) {
            retry()
            notify.error(T.toast.showcaseFull)
            return
          }
          saved.set(temp.id, row)
        }
        setItems((prev) => (prev ?? NONE).map((item) => saved.get(item.id) ?? item))
        notify.success(T.toast.showcaseUpdated)
      } catch (err) {
        console.error('[useShowcase] fill', err)
        retry()
        notify.error(T.toast.showcaseFailed)
      }
    },
    [items, allSlots, T, setItems, retry],
  )

  const remove = useCallback(
    async (item: ShowcaseItem) => {
      const before = items
      setItems((prev) => (prev ?? NONE).filter((i) => i.id !== item.id))
      try {
        await deleteItem(item)
        notify.success(T.toast.showcaseUpdated)
      } catch (err) {
        console.error('[useShowcase] remove', err)
        setItems(before)
        notify.error(T.toast.showcaseFailed)
      }
    },
    [items, T, setItems],
  )

  const arrange = useCallback(
    async (cells: (ShowcaseItem | null)[]) => {
      const before = items
      // Hidden games are not in the cells: each keeps its place, or takes the first free one if it was moved onto.
      const full = [...cells]
      allSlots.forEach((item, slot) => {
        if (!item || visible.includes(item)) return
        const at = full[slot] === null ? slot : full.indexOf(null)
        if (at >= 0) full[at] = item
      })
      setItems(full.flatMap((item, position) => item ? [{ ...item, position }] : []))
      try {
        await saveOrder(full)
      } catch (err) {
        console.error('[useShowcase] arrange', err)
        setItems(before)
        notify.error(T.toast.orderFailed)
      }
    },
    [items, allSlots, visible, T, setItems],
  )

  return { items: visible, isLoading: hiddenLoading || !enabled || read.isLoading, error: read.error, retry, has, add, addMany, slots, fill, remove, arrange, full: items.length >= SHOWCASE_MAX }
}
