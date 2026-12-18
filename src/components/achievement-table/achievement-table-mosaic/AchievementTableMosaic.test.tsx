import { render, screen } from '@testing-library/react'
import AchievementTableMosaic from './AchievementTableMosaic'

test('keeps the earned head when a search removes the entire unearned group', () => {
  const row = { id: '1', title: 'Done', description: '', earned: true, earnedAt: null, rarity: null, iconUrl: null }
  render(
    <AchievementTableMosaic
      id="results"
      source="steam"
      grouped
      filtered={[{ item: row, row, order: 0 }]}
      onOpen={jest.fn()}
      mosaic={({ items }) => items[0].title}
    />
  )
  expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Earned, 1')
  expect(document.getElementById('results')).toHaveTextContent('Done')
})
