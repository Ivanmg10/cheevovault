import { fireEvent, render, screen } from '@testing-library/react'
import { en } from '@/translations/en'
import { MARK } from '@/components/ui/shape'
import ShowcaseTile from './ShowcaseTile'

const item = {
  id: 1, source: 'ra' as const, gameId: 2, achievementKey: '3', gameTitle: 'Zelda',
  title: 'Champion', description: 'Finish the game', badge: '/badge.png', earnedAt: '2026-01-02T00:00:00Z',
}

test('selection rings the square and marks the name, keeping RA pixel art', () => {
  const select = jest.fn()
  const { rerender } = render(<ShowcaseTile item={item} selected={false} onSelect={select} />)
  const button = screen.getByRole('button', { name: item.title, pressed: false })
  expect(button.getElementsByClassName(MARK)).toHaveLength(0)
  fireEvent.click(button)
  expect(select).toHaveBeenCalledTimes(1)
  rerender(<ShowcaseTile item={item} selected onSelect={select} />)
  expect(button).toHaveAttribute('aria-pressed', 'true')
  expect(button.getElementsByClassName(MARK)).toHaveLength(1)
  expect(button.querySelector('img')).toHaveClass('[image-rendering:pixelated]', 'size-20', 'sm:size-24', 'uhd:size-28')
  expect(button.querySelector('img')?.parentElement).toHaveClass('ring-2', 'ring-accent', 'size-28', 'sm:size-32', 'uhd:size-40', 'group-hover:scale-105')
})

test('the grip and remove action are outside the selection button', () => {
  const remove = jest.fn()
  const select = jest.fn()
  render(<ShowcaseTile item={{ ...item, badge: null }} selected onSelect={select} handle={<button>Drag</button>} onRemove={remove} />)
  const button = screen.getByRole('button', { name: item.title })
  expect(button.querySelector('button')).toBeNull()
  expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  fireEvent.click(screen.getByRole('button', { name: en.showcase.remove + ': ' + item.title }))
  expect(remove).toHaveBeenCalledTimes(1)
  expect(select).not.toHaveBeenCalled()
})
