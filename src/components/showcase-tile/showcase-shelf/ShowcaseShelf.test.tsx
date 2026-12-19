import { fireEvent, render, screen } from '@testing-library/react'
import ShowcaseShelf, { ShowcaseShelfSkeleton } from './ShowcaseShelf'

const item = {
  id: 1, position: 0, source: 'ra' as const, gameId: 2, achievementKey: '3', gameTitle: 'Zelda',
  title: 'Champion', description: 'Finish the game', badge: '/badge.png', earnedAt: '2026-01-02T00:00:00Z',
}

test('selection follows the id through reordering and falls back to the first remaining item', () => {
  const items = [item, { ...item, id: 2, position: 4, achievementKey: '4', title: 'Second' }]
  const { rerender } = render(<ShowcaseShelf items={items} />)
  fireEvent.click(screen.getByRole('button', { name: 'Second' }))
  rerender(<ShowcaseShelf items={[items[1], item]} />)
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('Second')
  rerender(<ShowcaseShelf items={[item, { ...item, id: 3, achievementKey: '5', title: 'Third' }]} />)
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(item.title)
  expect(screen.getByRole('button', { pressed: true }).querySelector('img')).toHaveClass('size-16')
})

test('reserves five slots and a detail line while loading', () => {
  const { container } = render(<ShowcaseShelfSkeleton />)
  expect(container.querySelectorAll('.w-28 .size-28')).toHaveLength(5)
  expect(container.querySelector('.min-h-11')).toBeInTheDocument()
})
