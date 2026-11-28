import { fireEvent, render, screen } from '@testing-library/react'
import CollectionHardest from './CollectionHardest'
import { hardestOf, type HardFacts } from '@/utils/collectionCharts'
import type { PerfectGame } from '@/utils/perfectGames'

const game = (id: number, title: string, source: PerfectGame['source'] = 'psn'): PerfectGame => ({ key: `${source}:${id}`, source, id, title, subtitle: 'PS4', hardcore: false })
const GAMES = [game(1, 'Jak 3'), game(2, 'Saints Row IV'), game(3, 'Daxter'), game(4, 'Portal', 'steam')]
const draw = (facts: HardFacts | null, over: Partial<Parameters<typeof CollectionHardest>[0]> = {}) =>
  render(<CollectionHardest hardest={hardestOf(GAMES, facts)} loading={false} error={false} onRetry={() => {}} {...over} />)

test('the hardest first: its real share in the figure, a row per game, how many of the games have it', () => {
  draw({ 'psn:1': { rarity: 4.2, platinum: true, hardness: 1.1 }, 'psn:2': { rarity: 1.6, platinum: true, hardness: 1.9 } })
  expect(screen.getByText('1.6%', { selector: 'span.font-display' })).toBeInTheDocument()
  expect(screen.getByText('of players have the platinum of Saints Row IV')).toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'Share of players who have it: Saints Row IV: 1.6%, Jak 3: 4.2%' })).toBeInTheDocument()
  expect(screen.getByText(/2 of your 4 games have the data/)).toBeInTheDocument()
  expect(screen.getByText(/Vault Points difficulty/)).toBeInTheDocument()
})

test('the order is the hardness: a game of another platform with a bigger share can come first, and the bars follow it', () => {
  const { container } = draw({ 'psn:1': { rarity: 1, platinum: true, hardness: 1 }, 'steam:4': { rarity: 6, platinum: false, hardness: 2 } })
  expect(screen.getByText('6.0%', { selector: 'span.font-display' })).toBeInTheDocument()
  expect(screen.getByText('of players have the rarest achievement of Portal')).toBeInTheDocument()
  const bars = [...container.querySelectorAll<HTMLElement>('span[style*="width"]')].map((b) => b.style.width)
  expect(bars).toEqual(['max(2px, 100%)', 'max(2px, 50%)'])
})

test('a game with no platinum says it is its rarest achievement', () => {
  draw({ 'psn:3': { rarity: 7.5, platinum: false, hardness: 0.9 } })
  expect(screen.getByText('of players have the rarest achievement of Daxter')).toBeInTheDocument()
})

test('with finished games but no difficulty yet it says it is being worked out, and keeps its boxes', () => {
  draw(null)
  expect(screen.getByRole('status')).toHaveTextContent(/Working out how hard your games were/)
  expect(screen.queryByText('It will show once the rarity of your finished games is known')).not.toBeInTheDocument()
})

test('with no finished games at all it says when it will show', () => {
  draw(null, { hardest: hardestOf([], null) })
  expect(screen.getByText('It will show once the rarity of your finished games is known')).toBeInTheDocument()
})

test('while it is read it keeps its room', () => {
  draw(null, { loading: true })
  expect(screen.queryByText('None yet')).not.toBeInTheDocument()
})

test('a row tells its game, its platform, its share and how much rarer it is than the most common achievement, and says platinum when it is one', () => {
  draw({ 'psn:1': { rarity: 4.2, platinum: true, hardness: 1.3 }, 'psn:3': { rarity: 7.5, platinum: false, hardness: 0.5 } })
  fireEvent.focus(screen.getByRole('img', { name: 'Jak 3: 4.2%' }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('Jak 3')
  expect(screen.getByRole('tooltip')).toHaveTextContent('4.2%')
  expect(screen.getByRole('tooltip')).toHaveTextContent('Platinum')
  expect(screen.getByRole('tooltip')).toHaveTextContent('PlayStation')
  expect(screen.getByRole('tooltip')).toHaveTextContent('20 times rarer than the most common achievement of the game')
  fireEvent.blur(screen.getByRole('img', { name: 'Jak 3: 4.2%' }))
  fireEvent.focus(screen.getByRole('img', { name: 'Daxter: 7.5%' }))
  expect(screen.getByRole('tooltip')).not.toHaveTextContent('Platinum')
  expect(screen.getByRole('tooltip')).toHaveTextContent('3.2 times rarer')
})
