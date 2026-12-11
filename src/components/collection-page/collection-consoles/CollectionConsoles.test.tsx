import { fireEvent, render, screen } from '@testing-library/react'
import CollectionConsoles from './CollectionConsoles'
import { consolesOf } from '@/utils/collectionCharts'
import type { PerfectGame } from '@/utils/perfectGames'

jest.mock('@/components/game-icon/GameIcon', () => ({ __esModule: true, default: ({ id }: { id: number }) => <span data-testid={`icon-${id}`} /> }))

const game = (source: PerfectGame['source'], id: number, subtitle: string): PerfectGame => ({ key: `${source}:${id}`, source, id, title: `G${id}`, subtitle, hardcore: false })

test('how many consoles, a bar per console in its platform colour, the most first', () => {
  const { container } = render(<CollectionConsoles consoles={consolesOf([game('steam', 1, 'Steam'), game('steam', 2, 'Steam'), game('ra', 3, 'SNES')])} />)
  expect(screen.getByText('2', { selector: 'span.font-display span' })).toBeInTheDocument()
  expect(screen.getByText('consoles among your games')).toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'Games at 100 % by console: Steam: 2, SNES: 1' })).toBeInTheDocument()
  const bars = [...container.querySelectorAll<HTMLElement>('span[style*="width"]')]
  expect(bars.map((b) => [...b.classList].find((c) => /^bg-/.test(c)))).toEqual(['bg-steam', 'bg-chart-2'])
})

test('the consoles past the limit are one row called Others', () => {
  const games = Array.from({ length: 10 }, (_, i) => game('ra', i + 1, `Console ${i}`))
  render(<CollectionConsoles consoles={consolesOf(games)} />)
  expect(screen.getByText('Others')).toBeInTheDocument()
  expect(screen.getByText('10', { selector: 'span.font-display span' })).toBeInTheDocument()
})

test('with no game it says when it will show', () => {
  render(<CollectionConsoles consoles={consolesOf([])} />)
  expect(screen.getByText('It will show with your first game at 100 %')).toBeInTheDocument()
})

test('a console tells its count and up to three of its games, then the rest', () => {
  render(<CollectionConsoles consoles={consolesOf([game('ra', 1, 'SNES'), game('ra', 2, 'SNES'), game('ra', 3, 'SNES'), game('ra', 4, 'SNES'), game('ra', 5, 'GBA')])} />)
  fireEvent.pointerEnter(screen.getByRole('img', { name: 'SNES: 4' }))
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('SNES')
  expect(tip).toHaveTextContent('4 games')
  expect(tip).toHaveTextContent('G1')
  expect(tip).not.toHaveTextContent('G4')
  expect(tip).toHaveTextContent('+1')
})
