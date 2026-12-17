import { RefObject, useEffect, useState } from 'react'

/** Gap between cells, in px. Shared with the component that draws them. */
export const HEATMAP_GAP = 3

const ROWS = 7
const MIN_CELL = 17
const MAX_CELL = 28

/** As far back as both platforms are fetched — a year, in whole weeks. */
export const HEATMAP_MAX_DAYS = 365
const MAX_WEEKS = Math.ceil(HEATMAP_MAX_DAYS / 7)

export type HeatmapGrid = {
  /** Columns to draw. 0 until the box has been measured. */
  weeks: number
  /** Height of a cell, in px. */
  cell: number
  /** Width in px, always equal to the height. */
  cellWidth: number
  /** Days of history the columns cover, ending today. */
  days: number
}

export const UNMEASURED: HeatmapGrid = { weeks: 0, cell: 0, cellWidth: 0, days: 0 }

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * A year always, as on GitHub: the width sets the square cell (17–28 px);
 * a box narrower than the year at 17 px scrolls sideways.
 *
 * `todayDow` is today's weekday (0 = Sunday): the last column is the current
 * week, so the days counted back stop short by whatever is left of it.
 */
export function measureHeatmapGrid(width: number, todayDow: number): HeatmapGrid {
  if (width <= 0) return UNMEASURED

  const weeks = MAX_WEEKS
  const cell = clamp(Math.floor((width + HEATMAP_GAP) / weeks) - HEATMAP_GAP, MIN_CELL, MAX_CELL)
  const days = Math.min(HEATMAP_MAX_DAYS, weeks * ROWS - (6 - todayDow))

  return { weeks, cell, cellWidth: cell, days }
}

/** Only the width matters, so the height of the rendered grid cannot feed back into its size. */
export function useHeatmapGrid(ref: RefObject<HTMLElement | null>): HeatmapGrid {
  const [grid, setGrid] = useState<HeatmapGrid>(UNMEASURED)

  useEffect(() => {
    const box = ref.current
    if (!box) return

    const measure = () =>
      setGrid((prev) => {
        const next = measureHeatmapGrid(box.clientWidth, new Date().getDay())
        return next.weeks === prev.weeks && next.cell === prev.cell && next.cellWidth === prev.cellWidth ? prev : next
      })

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    return () => observer.disconnect()
  }, [ref])

  return grid
}
