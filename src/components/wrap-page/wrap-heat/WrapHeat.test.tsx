import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import WrapHeat from './WrapHeat'

test('the calendar is one picture with its count written out, a cell for each day from 1 January to 24 December', () => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')
  const { container } = render(<WrapHeat view={view} />)
  expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/^Your year day by day: \d+ days with an achievement$/)
  const cells = container.querySelectorAll('[role="img"] span.block')
  const drawn = [...cells].filter((c) => !c.className.includes('invisible'))
  expect(drawn).toHaveLength(358)
  expect(drawn.filter((c) => c.className.includes('bg-accent')).length).toBe(view.year.activeDays)
})

test('a day with more unlocks is drawn stronger, in steps of the accent, upright', () => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')
  const { container } = render(<WrapHeat view={view} />)
  const classes = new Set([...container.querySelectorAll('[role="img"] span.block')].map((c) => c.className.match(/bg-(?:ink|accent)[^ ]*/)?.[0]))
  expect([...classes].filter(Boolean).length).toBeGreaterThan(2)
  expect(container.innerHTML).not.toContain('skew')
})
