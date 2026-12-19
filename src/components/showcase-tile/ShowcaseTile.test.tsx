import { fireEvent, render, screen } from '@testing-library/react'
import { en } from '@/translations/en'
import { formatDate } from '@/utils/dates'
import ShowcaseTile from './ShowcaseTile'

const item = {
  id: 1, position: 0, source: 'ra' as const, gameId: 2, achievementKey: '3', gameTitle: 'Zelda',
  title: 'Champion', description: 'Finish the game', badge: '/badge.png', earnedAt: '2026-01-02T00:00:00Z',
}

test('shows the badge, achievement, game link and local date together', () => {
  render(<ShowcaseTile item={item} />)
  const article = screen.getByRole('article')
  expect(article).toHaveClass('group-hover:scale-105')
  const badge = article.querySelector(':scope > img')
  expect(badge).toHaveClass('[image-rendering:pixelated]', 'w-16', 'h-16')
  expect(badge).toHaveAttribute('width', '64')
  expect(badge).toHaveAttribute('height', '64')
  expect(screen.getByText(item.title)).toHaveClass('line-clamp-2', 'min-h-[2.5em]')
  expect(screen.getByText(item.description)).toHaveClass('sr-only')
  expect(screen.getByRole('link', { name: /Zelda/ })).toHaveAttribute('href', '/gameInfo/2')
  expect(screen.getByText(formatDate(item.earnedAt, 'en'))).toBeInTheDocument()
})

test('the grip and remove action appear on hover, focus or edit', () => {
  const remove = jest.fn()
  const props = { item: { ...item, badge: null }, handle: <button>Drag</button>, onRemove: remove }
  const { rerender } = render(<ShowcaseTile {...props} />)
  expect(screen.getByRole('article').querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  const grip = screen.getByRole('button', { name: 'Drag' })
  const cross = screen.getByRole('button', { name: en.showcase.remove + ': ' + item.title })
  expect(cross).toHaveClass('relative', 'tap-target')
  for (const control of [grip, cross]) {
    expect(control.parentElement).toHaveClass('opacity-0', 'group-hover:opacity-100', 'group-focus-within:opacity-100')
  }
  rerender(<ShowcaseTile {...props} showControls />)
  for (const control of [grip, cross]) expect(control.parentElement).toHaveClass('opacity-100')
  fireEvent.click(cross)
  expect(remove).toHaveBeenCalledTimes(1)
})
