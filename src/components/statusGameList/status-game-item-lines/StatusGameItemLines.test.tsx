import { render, screen } from '@testing-library/react'
import StatusGameItemLines from './StatusGameItemLines'
import { useRaGameMinutes } from '@/hooks/useRaPlaytime'
import type { CategoryGame } from '@/hooks/useGamesByCategory'

jest.mock('@/hooks/useRaPlaytime', () => ({ useRaGameMinutes: jest.fn() }))

const played = { ID: 42, GameID: 42, Title: 'Game', MaxPossible: 10, NumAwarded: 3 } as unknown as CategoryGame
const wanted = { ID: 42, Title: 'Game', AchievementsPublished: 10, PointsTotal: 100 } as unknown as CategoryGame
const extra = { possibleScore: 200, scoreAchieved: 50, scoreAchievedHardcore: 60, awards: [], lastPlayed: '2026-11-01 10:00:00' }

beforeEach(() => (useRaGameMinutes as jest.Mock).mockReturnValue(null))

test('the played game keeps its points beside its hours, asking the shared read for its own id', () => {
  ;(useRaGameMinutes as jest.Mock).mockReturnValue(125)
  render(<StatusGameItemLines game={played} extra={extra as never} />)
  expect(useRaGameMinutes).toHaveBeenCalledWith(42)
  expect(screen.getByText('60 / 200 points earned', { exact: false })).toBeInTheDocument()
  expect(screen.getByText('2.1 h')).toBeInTheDocument()
})

test('hours show even before the points are read, so they do not wait on the card', () => {
  ;(useRaGameMinutes as jest.Mock).mockReturnValue(60)
  render(<StatusGameItemLines game={played} />)
  expect(screen.getByText('1 h')).toBeInTheDocument()
})

test('no hours (0, missing or another player) draws no clock fact and keeps the points line', () => {
  render(<StatusGameItemLines game={played} extra={extra as never} />)
  expect(screen.getByText('60 / 200 points earned', { exact: false })).toBeInTheDocument()
  expect(screen.queryByText(/\d h/)).not.toBeInTheDocument()
})

test('a want-to-play game has no hours line', () => {
  ;(useRaGameMinutes as jest.Mock).mockReturnValue(60)
  render(<StatusGameItemLines game={wanted} />)
  expect(screen.queryByText('1 h')).not.toBeInTheDocument()
})
