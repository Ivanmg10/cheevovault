import { render } from '@testing-library/react'
import { useRef } from 'react'
import { FIT_PROPERTY, useStoryFit } from './useStoryFit'

const scale = () => document.documentElement.style.getPropertyValue(FIT_PROPERTY)

/** jsdom has no layout: the stage reports the height its content would take at the scale written on the root. */
function Probe({ need, room }: { need: number; room: number }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const set = (el: HTMLDivElement | null) => {
    if (el) {
      Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => room })
      Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => Math.round(need * Number(scale() || 1)) })
    }
    ref.current = el
  }
  useStoryFit(ref, 'a')
  return (
    <div ref={set}>
      <span />
    </div>
  )
}

afterEach(() => document.documentElement.style.removeProperty(FIT_PROPERTY))

test('a screen that fits stays at full size', () => {
  render(<Probe need={400} room={500} />)
  expect(scale()).toBe('1')
})

test('a screen that is too tall steps the root size down until it fits', () => {
  render(<Probe need={500} room={420} />)
  expect(scale()).toBe('0.8')
})

test('one that never fits stops at the smallest step', () => {
  render(<Probe need={900} room={200} />)
  expect(scale()).toBe('0.7')
})

test('a stage that still scrolls at the smallest step says so, so it can be scrolled', () => {
  const { container } = render(<Probe need={900} room={200} />)
  expect(container.firstElementChild).toHaveAttribute('data-overflow')
  const fits = render(<Probe need={400} room={500} />)
  expect(fits.container.firstElementChild).not.toHaveAttribute('data-overflow')
})

test('closing the story gives the root its size back', () => {
  const { unmount } = render(<Probe need={500} room={420} />)
  unmount()
  expect(scale()).toBe('')
})
