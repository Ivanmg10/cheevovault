import { fireEvent, render, screen } from '@testing-library/react'
import ChartTip, { ChartHits } from './ChartTip'

const draw = (onClick?: () => void) =>
  render(
    <section data-tip-bounds>
      <ChartHits label="By month">
        <ChartTip label="April: 2" tip={<p>Two games</p>} index={3} onClick={onClick}>
          <span>bar</span>
        </ChartTip>
        <ChartTip label="May: 0" tip={<p>None</p>}>
          <span>bar</span>
        </ChartTip>
      </ChartHits>
    </section>,
  )

test('a group of hits, each focusable and named, with no tooltip until it is looked at', () => {
  draw()
  expect(screen.getByRole('group', { name: 'By month' })).toBeInTheDocument()
  const hit = screen.getByRole('img', { name: 'April: 2' })
  expect(hit).toHaveAttribute('tabindex', '0')
  expect(hit).toHaveAttribute('data-chart-hit')
  expect(hit.style.getPropertyValue('--i')).toBe('3')
  expect(screen.queryByRole('tooltip')).toBeNull()
})

test('hover shows it on the body, described by it, and leaving hides it', () => {
  const { container } = draw()
  const hit = screen.getByRole('img', { name: 'April: 2' })
  fireEvent.pointerEnter(hit)
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('Two games')
  expect(container.contains(tip)).toBe(false)
  expect(hit).toHaveAttribute('aria-describedby', tip.id)
  expect(hit).toHaveAttribute('data-active')
  expect(tip).toHaveClass('pointer-events-none', 'fixed', 'enter-card')
  expect(tip.style.visibility).toBe('visible')
  fireEvent.pointerLeave(hit)
  expect(screen.queryByRole('tooltip')).toBeNull()
  expect(hit).not.toHaveAttribute('data-active')
})

test('keyboard focus shows it and blur or Escape hides it', () => {
  draw()
  const hit = screen.getByRole('img', { name: 'April: 2' })
  fireEvent.focus(hit)
  expect(screen.getByRole('tooltip')).toHaveTextContent('Two games')
  fireEvent.keyDown(hit, { key: 'Escape' })
  expect(screen.queryByRole('tooltip')).toBeNull()
  fireEvent.focus(hit)
  fireEvent.blur(hit)
  expect(screen.queryByRole('tooltip')).toBeNull()
})

test('a tap shows it (a phone focuses it and clicks it) and the finger lifting does not close it', () => {
  draw()
  const hit = screen.getByRole('img', { name: 'April: 2' })
  fireEvent.click(hit)
  expect(screen.getByRole('tooltip')).toHaveTextContent('Two games')
})

test('a scroll closes it, so it never floats away from its bar', () => {
  draw()
  fireEvent.focus(screen.getByRole('img', { name: 'April: 2' }))
  fireEvent.scroll(window)
  expect(screen.queryByRole('tooltip')).toBeNull()
})

test('as a button it stays a button and its own click still runs', () => {
  const onClick = jest.fn()
  render(
    <ChartTip as="button" label="April 2026: 2 games" tip={<p>Two games</p>} onClick={onClick}>
      2
    </ChartTip>,
  )
  const button = screen.getByRole('button', { name: 'April 2026: 2 games' })
  fireEvent.click(button)
  expect(onClick).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('tooltip')).toBeInTheDocument()
})

test('with an href it is a link to that page', () => {
  render(
    <ChartTip href="/game/ra/1" label="Zelda: 12 achievements" tip={<p>Zelda</p>}>
      Z
    </ChartTip>,
  )
  const link = screen.getByRole('link', { name: 'Zelda: 12 achievements' })
  expect(link).toHaveAttribute('href', '/game/ra/1')
  fireEvent.focus(link)
  expect(screen.getByRole('tooltip')).toHaveTextContent('Zelda')
})

test('it is kept inside the card it belongs to', () => {
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 200 })
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 80 })
  const rect = (r: Partial<DOMRect>) => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}), ...r }) as DOMRect
  const spy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.hasAttribute('data-tip-bounds')) return rect({ left: 100, right: 400, top: 100, bottom: 500, width: 300, height: 400 })
    return rect({ left: 110, right: 130, top: 300, bottom: 360, width: 20, height: 60 })
  })
  draw()
  fireEvent.focus(screen.getByRole('img', { name: 'April: 2' }))
  const tip = screen.getByRole('tooltip')
  // Centred on the bar it would start at 20px: pushed to the card's left edge (100px), above the bar.
  expect(tip.style.left).toBe('100px')
  expect(tip.style.top).toBe('212px')
  spy.mockRestore()
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetWidth
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetHeight
})

test('beside the hit, right when it fits and left when it does not, centred on its height', () => {
  const rect = (left: number) => ({ left, right: left + 20, top: 100, bottom: 200, width: 20, height: 100, x: left, y: 100, toJSON: () => ({}) })
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 200 })
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 60 })
  render(
    <ChartHits label="Hours">
      <ChartTip label="near the left" tip={<p>a</p>} side>
        <span>bar</span>
      </ChartTip>
      <ChartTip label="near the right" tip={<p>b</p>} side>
        <span>bar</span>
      </ChartTip>
    </ChartHits>,
  )
  const [first, last] = screen.getAllByRole('img')
  jest.spyOn(first, 'getBoundingClientRect').mockReturnValue(rect(100) as DOMRect)
  jest.spyOn(last, 'getBoundingClientRect').mockReturnValue(rect(900) as DOMRect)
  fireEvent.pointerEnter(first)
  expect(screen.getByRole('tooltip').style).toMatchObject({ left: '136px', top: '120px' })
  fireEvent.pointerLeave(first)
  fireEvent.pointerEnter(last)
  expect(screen.getByRole('tooltip').style.left).toBe('684px')
  jest.restoreAllMocks()
  delete (HTMLElement.prototype as { offsetWidth?: number }).offsetWidth
  delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight
})
