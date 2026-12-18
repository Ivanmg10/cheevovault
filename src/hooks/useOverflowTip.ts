import { useState } from 'react'

type RowEvent = { currentTarget: HTMLElement }
type PointerPosition = Pick<MouseEvent, 'clientX' | 'clientY'>

function isClipped(row: HTMLElement) {
  return Array.from(row.querySelectorAll('span.truncate')).some((line) => line.scrollWidth > line.clientWidth)
}

export function useOverflowTip() {
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null)
  const hide = () => setTip(null)

  const handlers = {
    onMouseEnter({ currentTarget, clientX, clientY }: RowEvent & PointerPosition) {
      setTip(isClipped(currentTarget) ? { x: clientX, y: clientY } : null)
    },
    onMouseMove({ clientX, clientY }: PointerPosition) {
      if (tip) setTip({ x: clientX, y: clientY })
    },
    onMouseLeave: hide,
    onFocus({ currentTarget }: RowEvent) {
      if (!isClipped(currentTarget)) return hide()
      const { right, top } = currentTarget.getBoundingClientRect()
      setTip({ x: right, y: top })
    },
    onBlur: hide,
  }

  return { tip, handlers }
}
