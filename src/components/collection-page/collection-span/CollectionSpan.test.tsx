import { render, screen } from '@testing-library/react'
import CollectionSpan from './CollectionSpan'
import { spans, type DatedGame } from '@/utils/collectionStats'

const at = (id: number, day: string): DatedGame => ({ game: { key: `ra:${id}`, source: 'ra', id, title: `Game ${id}`, subtitle: 'SNES', hardcore: true }, day })
const dated = [at(1, '2026-03-09'), at(2, '2026-03-20'), at(3, '2026-04-02')]
const firsts = { 'ra:1': '2026-03-07', 'ra:2': '2026-03-09', 'ra:3': '2026-04-02' }
const draw = (over: Partial<Parameters<typeof CollectionSpan>[0]> = {}) =>
  render(<CollectionSpan spans={spans(dated, firsts)} total={5} isLoading={false} error={false} onRetry={() => {}} {...over} />)

test('the fastest, the one that took longest and the usual, each with its days and the game', () => {
  draw()
  const figure = (label: string) => screen.getByText(label).parentElement!
  expect(figure('The fastest')).toHaveTextContent('0 days')
  expect(figure('The fastest')).toHaveTextContent('Game 3, Apr 2 to Apr 2')
  expect(figure('The one that took longest')).toHaveTextContent('11 days')
  expect(figure('The one that took longest')).toHaveTextContent('Game 2, Mar 9 to Mar 20')
  expect(figure('Typical for you')).toHaveTextContent('2 days')
})

test('how many games it could tell of how many there are', () => {
  draw()
  expect(screen.getByText('Of 3 of your 5 games: those whose first achievement date is saved.')).toBeInTheDocument()
})

test('while the first days are read it keeps its room, and says nothing it does not know', () => {
  draw({ spans: [], isLoading: true })
  expect(screen.getByText('The fastest')).toBeInTheDocument()
  expect(screen.queryByText(/Of \d+ of your/)).not.toBeInTheDocument()
  expect(screen.queryByText(/days/)).not.toBeInTheDocument()
})

test('with none known it says when it will show', () => {
  draw({ spans: [] })
  expect(screen.getAllByText('None yet')).toHaveLength(3)
  expect(screen.getByText('It will show once the dates of your first achievements are saved')).toBeInTheDocument()
})

test('a failed read offers to ask again', () => {
  const onRetry = jest.fn()
  draw({ spans: [], error: true, onRetry })
  screen.getByRole('button').click()
  expect(onRetry).toHaveBeenCalled()
})
