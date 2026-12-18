import { fireEvent, render, screen } from '@testing-library/react'
import AchievementViewToggle from './AchievementViewToggle'

test('a labelled group, the current view marked and the others reported when chosen', () => {
  const onChange = jest.fn()
  render(<AchievementViewToggle value="table" onChange={onChange} />)
  expect(screen.getByRole('group', { name: 'Achievements view' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Table' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'Mosaic' })).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(screen.getByRole('button', { name: 'Mosaic' }))
  expect(onChange).toHaveBeenCalledWith('mosaic')
})
