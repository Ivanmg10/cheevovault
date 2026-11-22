import { fireEvent, render, screen } from '@testing-library/react'
import CollectionPace from './CollectionPace'
import { paceOf, yearCounts, type DatedGame } from '@/utils/collectionStats'

const at = (id: number, day: string, title = `Game ${id}`): DatedGame => ({ game: { key: `ra:${id}`, source: 'ra', id, title, subtitle: 'SNES', hardcore: true }, day })
const dated = [at(1, '2024-03-02'), at(2, '2024-05-20'), at(3, '2025-01-05'), at(4, '2026-02-01'), at(5, '2026-02-11'), at(6, '2026-03-02', 'Jak 3')]
const draw = (list = dated) => render(<CollectionPace pace={paceOf(list, '2026-11-20')} years={yearCounts(list, 2026)} />)

test('this year so far, against the best before it, where it is going and how long since the last', () => {
  draw()
  expect(screen.getByText('games at 100% in 2026')).toBeInTheDocument()
  const figure = (label: string) => screen.getByText(label).parentElement!
  expect(figure('Before, your best year')).toHaveTextContent('2024')
  expect(figure('At this pace, by the end of 2026')).toHaveTextContent('3')
  expect(figure('Since the last one')).toHaveTextContent('263 days')
  expect(figure('Since the last one')).toHaveTextContent('Jak 3')
  expect(figure('Between one and the next, in 2026')).toHaveTextContent('15 days')
})

test('a bar per year, this year in the accent and the others quiet, and the figures said to a screen reader', () => {
  draw()
  const chart = screen.getByRole('group', { name: 'Games at 100% per year: 2024: 2, 2025: 1, 2026: 3' })
  const bars = [...chart.querySelectorAll('span[style*="height"]')]
  expect(bars).toHaveLength(3)
  expect(bars[2].className).toContain('bg-accent')
  expect(bars[0].className).toContain('bg-ink/10')
  expect(bars[2]).toHaveStyle({ height: 'max(4px, 100%)' })
})

test('with nothing this year or before there is no number to make up: it says none yet', () => {
  draw([])
  expect(screen.getByText('games at 100% in 2026')).toBeInTheDocument()
  expect(screen.getAllByText('None yet').length).toBeGreaterThanOrEqual(3)
  expect(screen.getByText('With two games')).toBeInTheDocument()
})

test('a year bar tells its year and its count', () => {
  draw()
  fireEvent.pointerEnter(screen.getByRole('img', { name: '2025: 1' }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('2025')
  expect(screen.getByRole('tooltip')).toHaveTextContent('1 game')
})
