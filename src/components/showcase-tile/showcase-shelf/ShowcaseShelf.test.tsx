import { fireEvent, render, screen } from '@testing-library/react'
import ShowcaseShelf, { ShowcaseShelfSkeleton } from './ShowcaseShelf'

const item = {
  id: 1, source: 'ra' as const, gameId: 2, achievementKey: '3', gameTitle: 'Zelda',
  title: 'Champion', description: 'Finish the game', badge: '/badge.png', earnedAt: '2026-01-02T00:00:00Z',
}

test('selection clamps when a slot disappears and stays there when refilled', () => {
  const items = [item, { ...item, id: 2, achievementKey: '4', title: 'Second' }]
  const { rerender } = render(<ShowcaseShelf items={items} />)
  fireEvent.click(screen.getByRole('button', { name: 'Second' }))
  rerender(<ShowcaseShelf items={[item]} />)
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(item.title)
  rerender(<ShowcaseShelf items={items} />)
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(item.title)
})

test('reserves five slots and a detail line while loading', () => {
  const { container } = render(<ShowcaseShelfSkeleton />)
  expect(container.querySelectorAll('.w-28 .size-28')).toHaveLength(5)
  expect(container.querySelector('.min-h-11')).toBeInTheDocument()
})
