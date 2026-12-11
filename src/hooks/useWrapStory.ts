import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { CURTAIN_MS, CURTAIN_SWAP_MS } from '@/hooks/useWelcomeSteps'
import { crossesCurtain, type WrapScreen } from '@/utils/wrapStory'

export type WrapStoryDirection = 'forward' | 'back'
export type WrapStoryTransition = { from: WrapScreen; to: WrapScreen; direction: WrapStoryDirection }

/**
 * Where the wrap's story is: the screen shown and the way the last move went. Between two acts (or two platforms) the welcome's
 * curtain passes, the screen changing under it while it is all covered (`CURTAIN_SWAP_MS` of `CURTAIN_MS`, the welcome's own
 * timings); inside an act the screen changes at once and slides in from the side. With reduced motion every move is at once.
 * Moves are ignored while the curtain is passing. Moving past either end does nothing: the end screen has its own way out.
 */
export function useWrapStory(screens: WrapScreen[]) {
  const reducedMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState<WrapStoryDirection>('forward')
  const [transition, setTransition] = useState<WrapStoryTransition | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const last = screens.length - 1

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function goTo(to: number) {
    if (transition || to === index || to < 0 || to > last) return
    const dir = to > index ? 'forward' : 'back'
    setDirection(dir)
    if (reducedMotion || !crossesCurtain(screens[index], screens[to])) {
      setIndex(to)
      return
    }
    setTransition({ from: screens[index], to: screens[to], direction: dir })
    timers.current.push(setTimeout(() => setIndex(to), CURTAIN_SWAP_MS), setTimeout(() => setTransition(null), CURTAIN_MS))
  }

  return {
    index,
    screen: screens[Math.min(index, last)],
    direction,
    transition,
    atEnd: index >= last,
    goTo,
    next: () => goTo(index + 1),
    prev: () => goTo(index - 1),
  }
}
