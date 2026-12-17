import { fireEvent, render, screen } from '@testing-library/react'
import ListRow, { LIST_ROW } from './ListRow'

test('defaults to the plain row and its clipped 40 px media', () => {
  render(<ListRow title="Plain" media="Icon" />)
  expect(screen.getByRole('button').className.trim()).toBe(LIST_ROW)
  expect(screen.getByText('Icon')).toHaveClass('w-10', 'h-10', 'rounded-box', 'overflow-hidden', 'bg-ink/10')
})

test('a card aligns at the top and leaves the 48 px media ring visible', () => {
  render(<ListRow look="card" title="Card" media="Icon" />)
  const row = screen.getByRole('button')
  expect(row).toHaveClass('items-start', 'p-3', 'bg-bg-main', 'ring-1', 'ring-inset', 'ring-ink/[0.06]')
  for (const token of ['items-center', 'px-2.5', 'py-1.5']) expect(row).not.toHaveClass(token)
  expect(screen.getByText('Icon').className).toBe('w-12 h-12 shrink-0 flex items-center justify-center')
})

test('a row is a button named by its title and line, with its media and trailing slot', () => {
  const onClick = jest.fn()
  render(<ListRow media={<span>icon</span>} title="Celeste" sub="Steam · 42 %" trailing={<span>›</span>} onClick={onClick} data-search-option />)
  const row = screen.getByRole('button', { name: /Celeste/ })
  expect(row).toHaveAttribute('type', 'button')
  expect(row).toHaveAttribute('data-search-option')
  expect(row).toHaveTextContent('Steam · 42 %')
  fireEvent.click(row)
  expect(onClick).toHaveBeenCalled()
})

test('with href it is a link that looks the same', () => {
  render(<ListRow href="/game/1" media={null} title="Celeste" />)
  expect(screen.getByRole('link', { name: 'Celeste' })).toHaveAttribute('href', '/game/1')
})

test('cuts its line to one, unless it wraps', () => {
  const { rerender } = render(<ListRow media={null} title="T" sub="A long line" />)
  expect(screen.getByText('A long line')).toHaveClass('truncate')
  rerender(<ListRow media={null} title="T" sub="A long line" wrap />)
  expect(screen.getByText('A long line')).not.toHaveClass('truncate')
  expect(screen.getByText('T')).not.toHaveClass('truncate')
})
