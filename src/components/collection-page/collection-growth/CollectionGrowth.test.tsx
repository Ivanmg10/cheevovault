import { render, screen } from '@testing-library/react'
import CollectionGrowth from './CollectionGrowth'
import { growthByMonth, type DatedGame } from '@/utils/collectionStats'

const mockPlot = jest.fn()
jest.mock('@/components/achivements-line-chart/achievements-line-plot/AchievementsLinePlot', () => ({
  __esModule: true,
  default: (props: object) => {
    mockPlot(props)
    return <div data-testid="plot" />
  },
}))

const at = (id: number, day: string): DatedGame => ({ game: { key: `ra:${id}`, source: 'ra', id, title: `Game ${id}`, subtitle: 'SNES', hardcore: true }, day })
const draw = (dated: DatedGame[], today = '2026-11-20') => render(<CollectionGrowth points={growthByMonth(dated, today)} dated={dated} />)
const lastProps = () => mockPlot.mock.calls[mockPlot.mock.calls.length - 1][0]

beforeEach(() => mockPlot.mockClear())

test('the line of the running total by month, dotted only on the months that gained, by the lazy plot', async () => {
  draw([at(1, '2026-08-02'), at(2, '2026-08-20'), at(3, '2026-10-05')])
  await screen.findByTestId('plot')
  const props = lastProps()
  expect(props).toMatchObject({ x: 'month', y: 'total', dotWhen: 'added' })
  expect(props.data.map((p: { month: string; total: number }) => [p.month, p.total])).toEqual([['2026-08', 2], ['2026-09', 2], ['2026-10', 3], ['2026-11', 3]])
  expect(props.onPick).toBeUndefined()
})

test('a short history labels every month, a long one each January by its year', async () => {
  draw([at(1, '2026-08-02')])
  await screen.findByTestId('plot')
  expect(lastProps().ticks).toEqual(['2026-08', '2026-09', '2026-10', '2026-11'])
  expect(lastProps().tick('2026-08')).toBe('Aug')
  mockPlot.mockClear()
  draw([at(1, '2023-08-02')])
  await screen.findAllByTestId('plot')
  expect(lastProps().ticks).toEqual(['2024-01', '2025-01', '2026-01'])
  expect(lastProps().tick('2025-01')).toBe('2025')
})

test('the milestones are ringed on the line and said in words, and the next mark is on the head', async () => {
  const many = Array.from({ length: 12 }, (_, i) => at(i + 1, `2026-0${1 + (i % 9)}-05`)).sort((a, b) => a.day.localeCompare(b.day))
  draw(many)
  await screen.findByTestId('plot')
  expect(lastProps().marks).toHaveLength(1)
  expect(screen.getByText('10 games')).toBeInTheDocument()
  expect(screen.getByText('Your next mark: 20 games, 8 to go')).toBeInTheDocument()
})

test('a screen reader gets the months that added games, with their games, as a list', () => {
  draw([at(1, '2026-08-02'), at(2, '2026-08-20')])
  expect(screen.getByText('August 2026: 2 games, 2 in total. Game 1, Game 2')).toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'Games at 100% over time: 2 games, since august 2026' })).toBeInTheDocument()
})

test('with nothing at 100% it keeps its room and says it will start to grow', () => {
  draw([])
  expect(screen.getByText('Your collection will start to grow with your first game at 100%')).toBeInTheDocument()
  expect(screen.queryByTestId('plot')).not.toBeInTheDocument()
})
