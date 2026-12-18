import { fireEvent, render, screen } from '@testing-library/react'
import { en } from '@/translations/en'
import ShowcaseTile from './ShowcaseTile'

const item = {
  id: 1, source: 'ra' as const, gameId: 2, achievementKey: '3', gameTitle: 'Zelda',
  title: 'Champion', description: 'Finish the game', badge: '/badge.png', earnedAt: '2026-01-02T00:00:00Z',
}

test('features the name and description with the label and pixel art', () => {
  render(<ShowcaseTile item={item} featured />)
  expect(screen.getByText(en.showcase.featured)).toBeInTheDocument()
  expect(screen.getByText(item.title)).toBeInTheDocument()
  expect(screen.getByText(item.description)).toHaveClass('line-clamp-3')
  expect(screen.getByRole('article').querySelector('img[src="/badge.png"]')).toHaveClass('[image-rendering:pixelated]')
})

test('ordinary public tiles have a description and no controls or label', () => {
  render(<ShowcaseTile item={item} />)
  expect(screen.getByText(item.description)).toHaveClass('line-clamp-2')
  expect(screen.queryByText(en.showcase.featured)).toBeNull()
  expect(screen.queryByRole('button')).toBeNull()
})

test('the labelled remove action calls its handler', () => {
  const remove = jest.fn()
  render(<ShowcaseTile item={item} onRemove={remove} />)
  fireEvent.click(screen.getByRole('button', { name: en.showcase.remove + ': ' + item.title }))
  expect(remove).toHaveBeenCalledTimes(1)
})
