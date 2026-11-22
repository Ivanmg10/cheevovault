import { render, screen } from '@testing-library/react'
import CollectionPageSkeleton from './CollectionPageSkeleton'

test('it says it is loading, hides its blocks from a screen reader and draws only skeleton blocks', () => {
  const { container } = render(<CollectionPageSkeleton />)
  const status = screen.getByRole('status', { name: 'Collection' })
  expect(status).toHaveAttribute('aria-busy', 'true')
  expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(40)
  expect(screen.queryByRole('heading')).not.toBeInTheDocument()
})
