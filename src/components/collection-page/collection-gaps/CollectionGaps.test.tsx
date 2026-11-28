import { render, screen } from '@testing-library/react'
import CollectionGaps from './CollectionGaps'
import { longestGap, monthRun, type DatedGame } from '@/utils/collectionStats'

const at = (id: number, day: string): DatedGame => ({ game: { key: `ra:${id}`, source: 'ra', id, title: `Game ${id}`, subtitle: 'SNES', hardcore: true }, day })
const dated = [at(1, '2026-01-01'), at(2, '2026-01-04'), at(3, '2026-03-04'), at(4, '2026-04-05')]
const draw = (list: DatedGame[]) => {
  const { run, months, since } = monthRun(list)
  return render(<CollectionGaps gap={longestGap(list)} run={run} months={months} since={since} />)
}

test('the longest gap with the two games around it, the longest run of months and how many months have a game', () => {
  draw(dated)
  expect(screen.getByText('59')).toBeInTheDocument()
  expect(screen.getByText('days, your longest gap')).toBeInTheDocument()
  expect(screen.getByText('From Game 2 (Jan 4) to Game 3 (Mar 4)')).toBeInTheDocument()
  expect(screen.getByText('months in a row with a game')).toBeInTheDocument()
  expect(screen.getByText('From march 2026 to april 2026')).toBeInTheDocument()
  expect(screen.getByText('months with a game at 100%')).toBeInTheDocument()
  expect(screen.getByText('Since january 2026')).toBeInTheDocument()
})

test('singular forms for one', () => {
  draw([at(1, '2026-01-01'), at(2, '2026-01-02')])
  expect(screen.getByText('day, your longest gap')).toBeInTheDocument()
  expect(screen.getByText('month in a row with a game')).toBeInTheDocument()
})

test('with nothing yet each line says when it will show, never a made-up number', () => {
  draw([])
  expect(screen.getByText('You need two games at 100 %')).toBeInTheDocument()
  expect(screen.getByText('Your first streak starts with your first game')).toBeInTheDocument()
  expect(screen.getByText('No games at 100% yet')).toBeInTheDocument()
})
