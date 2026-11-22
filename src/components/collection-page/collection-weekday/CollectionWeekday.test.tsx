import { fireEvent, render, screen } from '@testing-library/react'
import CollectionWeekday from './CollectionWeekday'

test('a bar per weekday from Monday in the reader language, the most frequent in the accent, said whole to a screen reader', () => {
  render(<CollectionWeekday counts={[1, 0, 0, 0, 3, 1, 3]} />)
  expect(screen.getByRole('group', { name: 'Games at 100% by weekday: Mon: 1, Tue: 0, Wed: 0, Thu: 0, Fri: 3, Sat: 1, Sun: 3' })).toBeInTheDocument()
  const bars = [...screen.getByRole('group').querySelectorAll('span[style*="height"]')]
  expect(bars.map((b) => b.className.includes('bg-accent'))).toEqual([false, false, false, false, true, false, true])
  expect(screen.getByText('The day of your last achievement, on your clock.')).toBeInTheDocument()
})

test('with no game no day is the most frequent', () => {
  render(<CollectionWeekday counts={[0, 0, 0, 0, 0, 0, 0]} />)
  expect([...screen.getByRole('group').querySelectorAll('span[style*="height"]')].some((b) => b.className.includes('bg-accent'))).toBe(false)
})

test('a day tells its full name and its count', () => {
  render(<CollectionWeekday counts={[1, 0, 0, 0, 3, 1, 3]} />)
  fireEvent.focus(screen.getByRole('img', { name: 'Friday: 3' }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('Friday')
  expect(screen.getByRole('tooltip')).toHaveTextContent('3 games')
})
