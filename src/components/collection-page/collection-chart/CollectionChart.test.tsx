import { render, screen } from '@testing-library/react'
import CollectionChart from './CollectionChart'

const draw = (over: Partial<Parameters<typeof CollectionChart>[0]> = {}) =>
  render(<CollectionChart title="Hours" figure="27 h" sub="the median" line="What each one cost." note="Of 3 of 4 games." {...over}><div data-testid="drawing" /></CollectionChart>)

test('its title, the big figure with what it is about, the drawing, the line and the note', () => {
  draw()
  expect(screen.getByRole('heading', { name: 'Hours' })).toBeInTheDocument()
  expect(screen.getByText('27 h')).toHaveClass('font-display', 'italic')
  expect(screen.getByText('the median')).toBeInTheDocument()
  expect(screen.getByTestId('drawing')).toBeInTheDocument()
  expect(screen.getByText('What each one cost.')).toBeInTheDocument()
  expect(screen.getByText('Of 3 of 4 games.')).toBeInTheDocument()
})

test('while its data is read it keeps its boxes and says nothing it does not know', () => {
  draw({ loading: true })
  expect(screen.queryByText('27 h')).not.toBeInTheDocument()
  expect(screen.queryByTestId('drawing')).not.toBeInTheDocument()
  expect(screen.queryByText('Of 3 of 4 games.')).not.toBeInTheDocument()
  expect(screen.getByText('What each one cost.')).toBeInTheDocument()
})

test('with nothing to draw it says when it will show, in the drawing place', () => {
  draw({ empty: 'It will show soon' })
  expect(screen.getByText('It will show soon')).toBeInTheDocument()
  expect(screen.queryByTestId('drawing')).not.toBeInTheDocument()
})

test('a failed read offers to ask again', () => {
  const onRetry = jest.fn()
  draw({ error: true, onRetry })
  screen.getByRole('button').click()
  expect(onRetry).toHaveBeenCalled()
})
