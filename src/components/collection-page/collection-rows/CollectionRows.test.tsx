import { render, screen } from '@testing-library/react'
import CollectionRows from './CollectionRows'

test('a row per entry with its name, its bar as long as its share in the tone and its value, said whole to a screen reader', () => {
  const { container } = render(<CollectionRows label="A: 3, B: 1" rows={[{ key: 'a', label: 'A', share: 1, value: '3', tone: 'psn' }, { key: 'b', label: 'B', share: 0.25, value: '1', tone: 'muted' }]} />)
  expect(screen.getByRole('img', { name: 'A: 3, B: 1' })).toBeInTheDocument()
  const bars = [...container.querySelectorAll<HTMLElement>('span[style*="width"]')]
  expect(bars.map((b) => b.style.width)).toEqual(['max(2px, 100%)', 'max(2px, 25%)'])
  expect(bars[0]).toHaveClass('bg-psn')
  expect(bars[1]).toHaveClass('bg-ink/10')
  expect(screen.getByText('3')).toBeInTheDocument()
})
