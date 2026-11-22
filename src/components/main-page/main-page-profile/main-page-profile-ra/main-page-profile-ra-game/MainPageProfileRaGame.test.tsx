import { render, screen } from '@testing-library/react'
import MainPageProfileRaGame from './MainPageProfileRaGame'
import { useRaGameMinutes } from '@/hooks/useRaPlaytime'
import type { RetroAchievementsGameWithAchievements } from '@/types/types'

jest.mock('@/hooks/useRaPlaytime', () => ({ useRaGameMinutes: jest.fn() }))

const game = { ID: 7, Title: 'Pokemon Sapphire', ConsoleName: 'Game Boy Advance', ImageIcon: '/Images/1.png', UserCompletion: '10%' } as unknown as RetroAchievementsGameWithAchievements

beforeEach(() => (useRaGameMinutes as jest.Mock).mockReturnValue(null))

test("the now playing card puts the game's hours after its console, from the shared read", () => {
  ;(useRaGameMinutes as jest.Mock).mockReturnValue(180)
  render(<MainPageProfileRaGame game={game} />)
  expect(useRaGameMinutes).toHaveBeenCalledWith(7)
  expect(screen.getByText(/Game Boy Advance.*3 h/)).toBeInTheDocument()
})

test('no hours (0, missing or another player) leaves the console alone', () => {
  render(<MainPageProfileRaGame game={game} />)
  expect(screen.getByText('Game Boy Advance')).toBeInTheDocument()
  expect(screen.queryByText(/\d h/)).not.toBeInTheDocument()
})
