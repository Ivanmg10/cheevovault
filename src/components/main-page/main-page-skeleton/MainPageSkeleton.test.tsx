import { render, screen } from '@testing-library/react'
import MainPageSkeleton from './MainPageSkeleton'
test('announces loading once and hides the shapes', () => {
  const { container } = render(<MainPageSkeleton />)
  expect(screen.getByRole('status', { name: '' })).toHaveTextContent('Loading your achievements')
  expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true')
  expect(container.querySelectorAll('.home-fit > [aria-hidden="true"]').length).toBeGreaterThan(0)
})

test('does not cover the screen', () => {
  const { container } = render(<MainPageSkeleton />)
  expect(container.querySelector('.fixed')).toBeNull()
})

test('draws both layouts, each in its own box, for the CSS to show one before React runs', () => {
  const { container } = render(<MainPageSkeleton />)
  const classic = container.querySelector('.home-if-classic')!
  const cover = container.querySelector('.home-if-cover')!
  expect(classic.querySelector('.home-cover')).toBeNull()
  expect(classic.querySelector('.home-fit-side [role="status"]')).toBeInTheDocument()
  expect(cover.querySelector('.home-cover')).toBeInTheDocument()
  expect(cover.querySelector('.home-fit-side [role="status"]')).toBeNull()
})

test('shows recently played without a provider', () => {
  const { container } = render(<MainPageSkeleton />)
  expect(container.querySelectorAll('.home-fit-scroll:only-child')).toHaveLength(2)
})

test('the skeleton keeps the same space above the stats as the page', () => {
  const { container } = render(<MainPageSkeleton />)
  expect(container.querySelector('[data-stats-section]')).toHaveClass('px-4', 'pb-4', 'pt-8', 'fit:pt-5')
})

test('the charts are the real ones loading, so nothing is swapped when they arrive', () => {
  const { container } = render(<MainPageSkeleton />)
  expect(container.querySelector('.home-if-classic [data-testid="heatmap-box"]')).toBeInTheDocument()
  expect(container.querySelector('.home-if-classic [data-testid="daily-chart"] path')).toBeInTheDocument()
})
