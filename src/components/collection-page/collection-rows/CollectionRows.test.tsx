import { fireEvent, render, screen } from '@testing-library/react'
import CollectionRows from './CollectionRows'

test('a row per entry with its name, its bar as long as its share in the tone and its value, said whole to a screen reader', () => {
  const { container } = render(<CollectionRows label="A: 3, B: 1" rows={[{ key: 'a', label: 'A', share: 1, value: '3', tone: 'psn', name: 'A: 3', tip: null }, { key: 'b', label: 'B', share: 0.25, value: '1', tone: 'muted', name: 'B: 1', tip: null }]} />)
  expect(screen.getByRole('group', { name: 'A: 3, B: 1' })).toBeInTheDocument()
  const bars = [...container.querySelectorAll<HTMLElement>('span[style*="width"]')]
  expect(bars.map((b) => b.style.width)).toEqual(['max(2px, 100%)', 'max(2px, 25%)'])
  expect(bars[0]).toHaveClass('bg-psn')
  expect(bars[1]).toHaveClass('bg-ink/10')
  expect(screen.getByText('3')).toBeInTheDocument()
})

test('each row is a hit named by its line, with its tooltip on hover', () => {
  render(<CollectionRows label="Rows" rows={[{ key: 'a', label: 'A', share: 1, value: '3', tone: 'psn', name: 'A: 3', tip: <p>About A</p> }]} />)
  fireEvent.pointerEnter(screen.getByRole('img', { name: 'A: 3' }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('About A')
})
