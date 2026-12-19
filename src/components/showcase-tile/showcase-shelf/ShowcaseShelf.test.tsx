import { render, screen } from '@testing-library/react'
import ShowcaseShelf, { ShowcaseShelfSkeleton } from './ShowcaseShelf'

const item = {
  id: 1, position: 0, source: 'ra' as const, gameId: 2, achievementKey: '3', gameTitle: 'Zelda',
  title: 'Champion', description: 'Finish the game', badge: '/badge.png', earnedAt: '2026-01-02T00:00:00Z',
}

test('centres occupied places in position order without selection or a detail line', () => {
  const second = { ...item, id: 2, position: 4, achievementKey: '4', title: 'Second' }
  const { container } = render(<ShowcaseShelf items={[second, item]} />)
  expect(screen.getByRole('list')).toHaveClass('flex', 'flex-wrap', 'justify-center', 'gap-3', 'enter-cards')
  const cells = screen.getAllByRole('listitem')
  expect(cells).toHaveLength(2)
  expect(cells[0]).toHaveTextContent(item.title)
  expect(cells[1]).toHaveTextContent(second.title)
  expect(screen.queryByRole('button')).toBeNull()
  expect(container.querySelector('[aria-live]')).toBeNull()
})

test('reserves five centred tiles while loading', () => {
  const { container } = render(<ShowcaseShelfSkeleton />)
  const row = container.firstElementChild!
  expect(row).toHaveClass('flex', 'flex-wrap', 'justify-center', 'gap-3')
  expect(row.children).toHaveLength(5)
  for (const slot of Array.from(row.children)) expect(slot).toHaveClass('rounded-tile', 'sm:w-40', 'h-44')
})
