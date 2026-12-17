import { useLayoutEffect, useState } from 'react'

/**
 * Position the box (relative) so it is the rows' offsetParent. Layout offsets
 * include wrapping and gaps but ignore transforms during the entrance animation.
 */
export function useFitRows<T extends HTMLElement>(min: number) {
  const [box, ref] = useState<T | null>(null)
  const [count, setCount] = useState(min)
  const [minHeight, setMinHeight] = useState(0)

  useLayoutEffect(() => {
    if (!box || typeof ResizeObserver === 'undefined') return

    const measure = () => {
      const limit = box.clientHeight + 0.5
      const bottoms = Array.from(box.children, child => {
        const row = child as HTMLElement
        return row.offsetTop + row.offsetHeight
      })
      const firstOutside = bottoms.findIndex(bottom => bottom > limit)
      setCount(Math.max(min, firstOutside === -1 ? bottoms.length : firstOutside))
      setMinHeight(bottoms[min - 1] ?? 0)
    }

    const sizes = new ResizeObserver(measure)
    const followRows = () => {
      sizes.disconnect()
      sizes.observe(box)
      for (const child of box.children) sizes.observe(child)
      measure()
    }
    followRows()
    const children = new MutationObserver(followRows)
    children.observe(box, { childList: true })
    return () => {
      children.disconnect()
      sizes.disconnect()
    }
  }, [box, min])

  return [ref, count, minHeight] as const
}
