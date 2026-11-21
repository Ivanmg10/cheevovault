import { render, screen } from '@testing-library/react'
import { buildWrapView } from '@/utils/wrapView'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import WrapGameOfYear from './WrapGameOfYear'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))
beforeAll(() => jest.useFakeTimers({ now: new Date('2026-12-26T12:00:00Z') }))
afterAll(() => jest.useRealTimers())

const view = buildWrapView(wrapSnapshot(), 'UTC')

test('by achievements: the game, its count, the days it took and the four that follow', () => {
  render(<WrapGameOfYear view={view} by="achievements" />)
  expect(screen.getByRole('heading', { level: 3, name: 'Yu-Gi-Oh! Forbidden Memories' })).toBeInTheDocument()
  expect(screen.getByText('121')).toBeInTheDocument()
  expect(screen.getByText(/achievements in \d+ days?, /)).toBeInTheDocument()
  expect(screen.getByRole('list')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')).toHaveLength(4)
})

test('by hours: the game with the most hours, and since when the hours are counted', () => {
  render(<WrapGameOfYear view={view} by="hours" />)
  expect(screen.getByRole('heading', { level: 3, name: 'Assassin\'s Creed The Ezio Collection' })).toBeInTheDocument()
  expect(screen.getByText('46 h')).toBeInTheDocument()
  expect(screen.getByText(/Hours are counted from Nov 21/)).toBeInTheDocument()
})

test('hours that cover the whole year say nothing about when they began', () => {
  render(<WrapGameOfYear view={buildWrapView(wrapSnapshot({ hoursSince: null }), 'UTC')} by="hours" />)
  expect(screen.queryByText(/Hours are counted from/)).not.toBeInTheDocument()
})

test('with no game for it the block is not drawn', () => {
  const { container } = render(<WrapGameOfYear view={buildWrapView(wrapSnapshot({ games: [] }), 'UTC')} by="hours" />)
  expect(container).toBeEmptyDOMElement()
})
