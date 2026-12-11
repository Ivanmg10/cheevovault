import { useLayoutEffect, type RefObject } from 'react'
import { fitScale } from '@/utils/wrapFit'

/** The custom property the story's `html` font size is multiplied by (see `WrapStory`'s style). */
export const FIT_PROPERTY = '--wrap-fit'

/**
 * Keeps the story's screen inside its stage: when `stage` scrolls (its content is taller than the room), the root font size
 * steps down (`--wrap-fit`, in rem like the rest) until it does not, measured before the frame is painted. When even the smallest
 * step leaves it scrolling, the stage says so (`data-overflow`), so it takes the pointer and can be scrolled. Written straight to
 * the DOM, never through state, and measured again when the screen's own size changes (a cover that loads). `key` is the
 * screen shown. The property is removed when the story closes.
 */
export function useStoryFit(stage: RefObject<HTMLElement | null>, key: string) {
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const root = document.documentElement
    const set = (scale: number) => root.style.setProperty(FIT_PROPERTY, String(scale))
    const overflows = () => el.scrollHeight > el.clientHeight + 1
    const fit = () => {
      set(fitScale((scale) => (set(scale), !overflows())))
      el.toggleAttribute('data-overflow', overflows())
    }
    fit()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
    if (el.firstElementChild) observer?.observe(el.firstElementChild)
    return () => observer?.disconnect()
  }, [stage, key])

  useLayoutEffect(
    () => () => {
      document.documentElement.style.removeProperty(FIT_PROPERTY)
    },
    [],
  )
}
