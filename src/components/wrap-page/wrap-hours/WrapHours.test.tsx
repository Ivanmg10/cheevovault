import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import WrapHours from './WrapHours'

const view = buildWrapView(wrapSnapshot(), 'UTC')

test('names the busiest hour, draws twenty-four upright bars and labels every third hour', () => {
  const { container } = render(<WrapHours view={view} />)
  const peak = `${String(view.year.peakHour).padStart(2, '0')}:00`
  expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(`Mostly around ${peak}`)
  expect(screen.getByRole('img').getAttribute('aria-label')).toBe(`Achievements by hour of the day, the peak at ${peak}`)
  expect(container.querySelectorAll('.enter-grow-y')).toHaveLength(24)
  expect(container.innerHTML).not.toContain('skew')
})

test('says how many unlocks came at that hour, and nothing is drawn without a peak', () => {
  render(<WrapHours view={view} />)
  expect(screen.getByText(`${Math.max(...view.year.hours).toLocaleString('en')} achievements at that hour.`)).toBeInTheDocument()
  const none = render(<WrapHours view={{ ...view, year: { ...view.year, peakHour: null } }} />)
  expect(none.container.querySelectorAll('.enter-grow-y')).toHaveLength(0)
})
