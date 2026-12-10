import { render } from '@testing-library/react'
import RecordBars from './RecordBars'

const bars = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('.enter-grow-y')]

test('one bar per period, the record in the accent, the current one outlined, the rest quiet', () => {
  const { container } = render(<RecordBars values={[10, 50, 0, 20]} record={50} />)
  const [a, b, c, d] = bars(container)
  expect(bars(container)).toHaveLength(4)
  expect(a.className).toContain('bg-ink/10')
  expect(b.className).toContain('bg-accent')
  expect(b.style.height).toBe('max(2px, 100%)')
  expect(c.style.height).toBe('max(0px, 0%)')
  expect(d.className).toContain('bg-accent/35')
  expect(d.className).toContain('ring-accent')
})

test('the dashed line marks the record against the tallest of the series', () => {
  const { container } = render(<RecordBars values={[10]} record={40} />)
  expect(container.querySelector<HTMLElement>('.border-dashed')!.style.bottom).toBe('100%')
})

test('decorative: hidden from a screen reader', () => {
  const { container } = render(<RecordBars values={[1]} record={1} />)
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
})

test('with hit, every bar is a hit: a button when it opens something, a picture that speaks otherwise', () => {
  const { getByRole } = render(<RecordBars values={[0, 5]} record={5} label="Days" hit={(i) => ({ label: `Day ${i}`, tip: 'x', onClick: i ? () => {} : undefined })} />)
  expect(getByRole('group', { name: 'Days' })).toBeInTheDocument()
  expect(getByRole('img', { name: 'Day 0' })).toBeInTheDocument()
  expect(getByRole('button', { name: 'Day 1' })).toBeInTheDocument()
})
