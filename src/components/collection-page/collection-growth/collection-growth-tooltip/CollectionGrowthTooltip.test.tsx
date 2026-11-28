import { render, screen } from '@testing-library/react'
import CollectionGrowthTooltip from './CollectionGrowthTooltip'
import type { GrowthPoint } from '@/utils/collectionStats'

jest.mock('@/components/game-icon/GameIcon', () => ({ __esModule: true, default: ({ id }: { id: number }) => <span data-testid={`icon-${id}`} /> }))

const dated = (id: number, day: string) => ({ game: { key: `ra:${id}`, source: 'ra' as const, id, title: `Game ${id}`, subtitle: 'SNES', hardcore: true }, day })
const point = (games: ReturnType<typeof dated>[], total = 14): GrowthPoint => ({ month: '2026-03', added: games.length, total, games })

test('the month, what it added and the total by its end, and its games with their day', () => {
  render(<CollectionGrowthTooltip active payload={[{ payload: point([dated(1, '2026-03-09'), dated(2, '2026-03-14')]) }]} />)
  expect(screen.getByText('March 2026')).toBeInTheDocument()
  expect(screen.getByText('+2')).toBeInTheDocument()
  expect(screen.getByText('14')).toBeInTheDocument()
  expect(screen.getByText('Game 1')).toBeInTheDocument()
  expect(screen.getByText('Mar 9')).toBeInTheDocument()
  expect(screen.queryByText(/and \d+ more/)).not.toBeInTheDocument()
})

test('only three games show, the rest are counted', () => {
  render(<CollectionGrowthTooltip active payload={[{ payload: point([1, 2, 3, 4, 5].map((i) => dated(i, '2026-03-09'))) }]} />)
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByText('and 2 more')).toBeInTheDocument()
})

test('a quiet month still says what the collection had, with no list', () => {
  render(<CollectionGrowthTooltip active payload={[{ payload: point([]) }]} />)
  expect(screen.getByText('+0')).toBeInTheDocument()
  expect(screen.queryByRole('list')).not.toBeInTheDocument()
})

test('nothing when it is not active', () => {
  const { container } = render(<CollectionGrowthTooltip active={false} payload={[{ payload: point([]) }]} />)
  expect(container).toBeEmptyDOMElement()
})
