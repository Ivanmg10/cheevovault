import { render, screen } from '@testing-library/react'
import CollectionBars from './CollectionBars'

test('a bar per entry, as tall as its share of the biggest, the accent one marked and a zero kept thin', () => {
  render(<CollectionBars label="By day" bars={[{ key: 1, label: 'Mon', count: 4, accent: true }, { key: 2, label: 'Tue', count: 2 }, { key: 3, label: 'Wed', count: 0 }]} />)
  const bars = [...screen.getByRole('img', { name: 'By day' }).querySelectorAll('span[style*="height"]')]
  expect(bars.map((b) => (b as HTMLElement).style.height)).toEqual(['max(4px, 100%)', 'max(4px, 50%)', 'max(2px, 0%)'])
  expect(bars[0].className).toContain('bg-accent')
  expect(bars[1].className).toContain('bg-ink/10')
  expect(screen.getByText('Mon')).toBeInTheDocument()
  expect(screen.getByText('4')).toBeInTheDocument()
})

test('with no data at all the bars stay flat instead of dividing by zero', () => {
  render(<CollectionBars label="Empty" bars={[{ key: 1, label: 'Mon', count: 0 }]} />)
  expect(screen.getByRole('img', { name: 'Empty' }).querySelector('span[style*="height"]')).toHaveStyle({ height: 'max(2px, 0%)' })
})
