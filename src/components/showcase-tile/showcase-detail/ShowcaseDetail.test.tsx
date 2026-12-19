import { render, screen } from '@testing-library/react'
import { formatDate } from '@/utils/dates'
import ShowcaseDetail from './ShowcaseDetail'

const item = {
  id: 1, position: 0, source: 'ra' as const, gameId: 2, achievementKey: '3', gameTitle: 'Zelda',
  title: 'Champion', description: 'Finish the game', badge: '/badge.png', earnedAt: '2026-01-02T00:00:00Z',
}

test('announces the achievement, description, game and local date together', () => {
  render(<ShowcaseDetail item={item} subject="luna" />)
  const line = screen.getByText(item.title).closest('[aria-live="polite"]')
  expect(line).toHaveTextContent(item.description)
  expect(line).toHaveTextContent(formatDate(item.earnedAt, 'en'))
  expect(screen.getByRole('link', { name: /Zelda/ })).toHaveAttribute('href', '/user/luna/ra/2')
})
