import { fireEvent, render, screen } from '@testing-library/react'
import CollectionHardest from './CollectionHardest'
import { hardestOf } from '@/utils/collectionCharts'
import type { PerfectGame } from '@/utils/perfectGames'

const game = (id: number, title: string): PerfectGame => ({ key: `psn:${id}`, source: 'psn', id, title, subtitle: 'PS4', hardcore: false })
const GAMES = [game(1, 'Jak 3'), game(2, 'Saints Row IV'), game(3, 'Daxter')]
const draw = (facts: Record<string, { rarity: number; platinum: boolean }> | null, over: Partial<Parameters<typeof CollectionHardest>[0]> = {}) =>
  render(<CollectionHardest hardest={hardestOf(GAMES, facts)} loading={false} error={false} onRetry={() => {}} {...over} />)

test('the rarest first: its share in the figure, a row per game, how many of the games have it', () => {
  draw({ 'psn:1': { rarity: 4.2, platinum: true }, 'psn:2': { rarity: 1.6, platinum: true } })
  expect(screen.getByText('1.6%', { selector: 'span.font-display' })).toBeInTheDocument()
  expect(screen.getByText('of players have the platinum of Saints Row IV')).toBeInTheDocument()
  expect(screen.getByRole('group', { name: 'Share of players who have it: Saints Row IV: 1.6%, Jak 3: 4.2%' })).toBeInTheDocument()
  expect(screen.getByText(/Of 2 of your 3 games/)).toBeInTheDocument()
})

test('a game with no platinum says it is its rarest achievement', () => {
  draw({ 'psn:3': { rarity: 7.5, platinum: false } })
  expect(screen.getByText('of players have the rarest achievement of Daxter')).toBeInTheDocument()
})

test('with nothing kept it says when it will show', () => {
  draw(null)
  expect(screen.getByText('It will show once the rarity of your finished games is known')).toBeInTheDocument()
})

test('while it is read it keeps its room', () => {
  draw(null, { loading: true })
  expect(screen.queryByText('None yet')).not.toBeInTheDocument()
})

test('a row tells its game, its platform and its share, and says platinum when it is one', () => {
  draw({ 'psn:1': { rarity: 4.2, platinum: true }, 'psn:3': { rarity: 7.5, platinum: false } })
  fireEvent.focus(screen.getByRole('img', { name: 'Jak 3: 4.2%' }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('Jak 3')
  expect(screen.getByRole('tooltip')).toHaveTextContent('4.2%')
  expect(screen.getByRole('tooltip')).toHaveTextContent('Platinum')
  expect(screen.getByRole('tooltip')).toHaveTextContent('PlayStation')
  fireEvent.blur(screen.getByRole('img', { name: 'Jak 3: 4.2%' }))
  fireEvent.focus(screen.getByRole('img', { name: 'Daxter: 7.5%' }))
  expect(screen.getByRole('tooltip')).not.toHaveTextContent('Platinum')
})
