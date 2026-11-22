import { useLayoutEffect, useState } from 'react'

/** How many of `widths` (px, in order) fit in `box` px with `gap` between them: at least one, and all of them when nothing is measured. */
export function fitAcross(widths: number[], box: number, gap: number): number {
  if (!box || !widths.length) return widths.length
  let used = 0
  let n = 0
  for (const w of widths) {
    const next = used + (n ? gap : 0) + w
    if (next > box) break
    used = next
    n++
  }
  return Math.max(1, n)
}

/**
 * How many items of a row fit across its box, following it as it resizes. The items are all the same height (the first child
 * is measured) and each one's width is that height times its ratio (width over height), so the row can show exactly the
 * ones that fit whole, in one line. Measured in a layout effect, before the first paint. Until it is measured (and on the
 * server) every item shows.
 */
export function useFitAcross<T extends HTMLElement>(ratios: number[], gap: number) {
  const [box, ref] = useState<T | null>(null)
  const [count, setCount] = useState(ratios.length)
  const key = ratios.join(',')
  useLayoutEffect(() => {
    if (!box || typeof ResizeObserver === 'undefined') return
    const list = key ? key.split(',').map(Number) : []
    const measure = () => {
      const height = (box.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0
      setCount(height ? fitAcross(list.map((r) => r * height), box.clientWidth, gap) : list.length)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [box, key, gap])
  return [ref, Math.min(count, ratios.length)] as const
}
