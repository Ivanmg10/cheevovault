import { render, screen } from '@testing-library/react'
import CollectionChartLegend from './CollectionChartLegend'

test('a dot in the platform colour and its name, for the platforms given only, hidden from a screen reader', () => {
  const { container } = render(<CollectionChartLegend sources={['steam', 'ra']} />)
  expect(screen.getByText('Steam')).toBeInTheDocument()
  expect(screen.getByText('RetroAchievements')).toBeInTheDocument()
  expect(screen.queryByText('PlayStation')).not.toBeInTheDocument()
  expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  expect(container.querySelector('.bg-steam')).toBeInTheDocument()
})
