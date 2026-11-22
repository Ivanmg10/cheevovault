import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import WrapMonths from './WrapMonths'

const view = buildWrapView(wrapSnapshot(), 'UTC')

test('the best days count is the figure, with the week and month beside it', () => {
  render(<WrapMonths view={view} />)
  expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(`${view.year.bestDay!.n}`)
  expect(screen.getByText(/Your best week, /)).toBeInTheDocument()
  expect(screen.getByText(/Your best month, /)).toBeInTheDocument()
})

test('the months are one picture with the figures written out, twelve upright bars with the best in the accent', () => {
  const { container } = render(<WrapMonths view={view} />)
  expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/^Achievements per month: Jan 134, Feb 143,/)
  const bars = container.querySelectorAll('[aria-hidden="true"].enter-grow-y')
  expect(bars).toHaveLength(12)
  expect([...bars].filter((b) => /(^| )bg-accent( |$)/.test(b.className))).toHaveLength(1)
  expect(container.innerHTML).not.toContain('skew')
})

test('names the game when the day went to one, and says nothing of one when it did not', () => {
  const day = view.year.bestDay!
  const all = { ...view, year: { ...view.year, bestDay: { ...day, top: { ...day.top, n: day.n } } } }
  const { rerender } = render(<WrapMonths view={all} />)
  expect(screen.getByText(/all in /)).toBeInTheDocument()
  const none = { ...view, year: { ...view.year, bestDay: { ...day, n: 100, top: { ...day.top, n: 10 } } } }
  rerender(<WrapMonths view={none} />)
  expect(screen.queryByText(/all in |mostly in /)).not.toBeInTheDocument()
})

test('with no best day there is no block', () => {
  const { container } = render(<WrapMonths view={{ ...view, year: { ...view.year, bestDay: null } }} />)
  expect(container).toBeEmptyDOMElement()
})
