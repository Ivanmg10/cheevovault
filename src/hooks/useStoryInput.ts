import { useEffect, useRef, type PointerEvent } from 'react'

/** How far a finger or a pointer must travel sideways to be a swipe rather than a tap, in px. */
export const SWIPE_PX = 48

/** What a key does, or nothing (nothing while a dialog is open): arrows move, Space and Enter go on (unless a control has the focus, which keeps them), Escape leaves. */
function actionOf(e: KeyboardEvent): 'next' | 'prev' | 'skip' | null {
  // A dialog on top (the share dialog) owns the keys: the story under it stays where it is.
  if (document.querySelector('[role=dialog], [role=alertdialog]')) return null
  if (e.altKey || e.ctrlKey || e.metaKey) return null
  if (e.key === 'ArrowRight') return 'next'
  if (e.key === 'ArrowLeft') return 'prev'
  if (e.key === 'Escape') return 'skip'
  if (e.key !== 'Enter' && e.key !== ' ') return null
  const target = e.target instanceof Element ? e.target : null
  return target?.closest('button, a, input, textarea, select, [role="region"]') ? null : 'next'
}

/**
 * How the wrap's story is moved: the arrow keys, Space and Enter (next), Escape (leave), and a swipe sideways (left goes on, right
 * goes back). Returns the pointer handlers for the story's root and `wasSwipe`, which a tap zone asks so that the click that ends a
 * swipe is not taken as a tap too. Handlers are read at the moment of the event, so the caller may pass new closures every render.
 */
export function useStoryInput({ next, prev, skip }: { next: () => void; prev: () => void; skip: () => void }) {
  const latest = useRef({ next, prev, skip })
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)

  useEffect(() => {
    latest.current = { next, prev, skip }
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = e.defaultPrevented ? null : actionOf(e)
      if (!action) return
      e.preventDefault()
      latest.current[action]()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return {
    onPointerDown: (e: PointerEvent) => {
      // Events inside a dialog opened from the story bubble up through React's tree: they are not swipes of the story.
      if (e.target instanceof Element && e.target.closest('[role=dialog], [role=alertdialog]')) return
      start.current = { x: e.clientX, y: e.clientY }
      swiped.current = false
    },
    onPointerUp: (e: PointerEvent) => {
      const from = start.current
      start.current = null
      if (!from) return
      const dx = e.clientX - from.x
      if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(e.clientY - from.y) * 1.5) return
      swiped.current = true
      if (dx < 0) latest.current.next()
      else latest.current.prev()
    },
    onPointerCancel: () => {
      start.current = null
    },
    wasSwipe: () => swiped.current,
  }
}
