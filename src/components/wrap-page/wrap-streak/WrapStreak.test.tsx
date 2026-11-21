import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { streakTier } from '@/utils/streakTier'
import WrapStreak from './WrapStreak'

const withStreak = (days: number) => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')
  return { ...view, year: { ...view.year, streak: { days, start: '2026-05-02', end: '2026-06-05' } } }
}

test('the streak is on a leaning plate in its own tier colour, never the years', () => {
  render(<WrapStreak view={withStreak(35)} />)
  const plate = screen.getByText('35 days')
  expect(plate).toHaveAttribute('data-tier', streakTier(35).id)
  expect(plate.style.getPropertyValue('--plate')).toBe(`rgb(${streakTier(35).color} / 0.16)`)
  expect(plate.style.color).toContain('var(--streak-hue)')
  expect(plate.className).toContain('before:skew-x-(--slant)')
  expect(plate.className).not.toContain('text-wrap-ink')
})

test('a longer streak is another tier, so another colour', () => {
  const { rerender } = render(<WrapStreak view={withStreak(12)} />)
  const first = screen.getByText('12 days').style.getPropertyValue('--plate')
  rerender(<WrapStreak view={withStreak(55)} />)
  expect(screen.getByText('55 days').style.getPropertyValue('--plate')).not.toBe(first)
})

test('says from which day to which, and draws nothing without a streak', () => {
  const { container, rerender } = render(<WrapStreak view={withStreak(35)} />)
  expect(screen.getAllByText(/From .* to .*./)[0]).toBeInTheDocument()
  const view = buildWrapView(wrapSnapshot(), 'UTC')
  rerender(<WrapStreak view={{ ...view, year: { ...view.year, streak: null } }} />)
  expect(container).toBeEmptyDOMElement()
})

test('under it each platform has its own streak and the years days with an achievement, so the card is not left with blank room', () => {
  const view = buildWrapView(wrapSnapshot(), 'UTC')
  render(<WrapStreak view={view} />)
  expect(screen.getByText('Each platform on its own')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem').length).toBe(view.streakBy.length)
  expect(screen.getByText('Days with an achievement')).toBeInTheDocument()
})
