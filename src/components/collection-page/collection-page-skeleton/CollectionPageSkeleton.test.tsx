import { render, screen } from '@testing-library/react'
import CollectionPageSkeleton, { COLLECTION_FRAME } from './CollectionPageSkeleton'

test('it says it is loading, hides its blocks from a screen reader and draws only skeleton blocks', () => {
  const { container } = render(<CollectionPageSkeleton />)
  const status = screen.getByRole('status', { name: 'Collection' })
  expect(status).toHaveAttribute('aria-busy', 'true')
  expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(40)
  expect(screen.queryByRole('heading')).not.toBeInTheDocument()
})

test('it has the other pages frame (full width, no cap) and the library cards, like the page', () => {
  const { container } = render(<CollectionPageSkeleton />)
  const frame = screen.getByRole('status')
  expect(frame.className).toBe(COLLECTION_FRAME)
  expect(frame.className).not.toMatch(/max-w/)
  expect(container.querySelector('.rounded-tile.bg-bg-card')).toBeNull()
  expect(container.querySelectorAll('.rounded-card.bg-bg-card').length).toBeGreaterThan(5)
})
