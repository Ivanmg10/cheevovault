import { fireEvent, render, screen } from '@testing-library/react'
import CollectionBars from './CollectionBars'

const bar = (key: number, label: string, count: number) => ({ key, label, count, name: `${label}: ${count}`, tip: <p>{label}</p> })

test('a bar per entry, as tall as its share of the biggest, the accent one marked and a zero kept thin', () => {
  render(<CollectionBars label="By day" bars={[{ ...bar(1, 'Mon', 4), accent: true }, bar(2, 'Tue', 2), bar(3, 'Wed', 0)]} />)
  const bars = [...screen.getByRole('group', { name: 'By day' }).querySelectorAll('span[style*="height"]')]
  expect(bars.map((b) => (b as HTMLElement).style.height)).toEqual(['max(4px, 100%)', 'max(4px, 50%)', 'max(2px, 0%)'])
  expect(bars[0].className).toContain('bg-accent')
  expect(bars[1].className).toContain('bg-ink/10')
  expect(screen.getByText('Mon')).toBeInTheDocument()
  expect(screen.getByText('4')).toBeInTheDocument()
})

test('with no data at all the bars stay flat instead of dividing by zero', () => {
  render(<CollectionBars label="Empty" bars={[bar(1, 'Mon', 0)]} />)
  expect(screen.getByRole('group', { name: 'Empty' }).querySelector('span[style*="height"]')).toHaveStyle({ height: 'max(2px, 0%)' })
})

test('while one bar is looked at it is the active one and the others are not, so the row can dim them', () => {
  const bars = [1, 2].map((n) => ({ key: n, label: `B${n}`, count: n, name: `Bar ${n}`, tip: <p>Tip {n}</p> }))
  render(<CollectionBars label="Row" bars={bars} />)
  fireEvent.focus(screen.getByRole('img', { name: 'Bar 2' }))
  expect(screen.getByRole('img', { name: 'Bar 2' })).toHaveAttribute('data-active')
  expect(screen.getByRole('img', { name: 'Bar 1' })).not.toHaveAttribute('data-active')
  expect(screen.getByRole('tooltip')).toHaveTextContent('Tip 2')
})
