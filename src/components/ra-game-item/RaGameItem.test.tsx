import { render, screen } from '@testing-library/react'
import { useSession } from 'next-auth/react'
import { RaPlaytimeProvider } from '@/context/RaPlaytimeContext'
import { useSubject } from '@/context/SubjectContext'
import RaGameItem from './RaGameItem'
import type { RecentlyPlayedGame } from '@/types/types'

jest.mock('@/context/SubjectContext', () => ({ useSubject: jest.fn() }))

beforeEach(() => {
  jest.clearAllMocks()
  ;(useSubject as jest.Mock).mockReturnValue(null)
})

function game(overrides: Partial<RecentlyPlayedGame> = {}): RecentlyPlayedGame {
  return {
    GameID: 42,
    Title: 'Pokémon Emerald',
    ImageIcon: '/Images/001.png',
    ConsoleName: 'Game Boy Advance',
    LastPlayed: '2024-01-15 20:30:00',
    NumPossibleAchievements: 80,
    PossibleScore: 600,
    NumAchieved: 20,
    ScoreAchieved: 150,
    NumAchievedHardcore: 20,
    ScoreAchievedHardcore: 150,
    ...overrides,
  }
}

test('shows title, console, progress and the counts', () => {
  render(<RaGameItem game={game()} expanded={false} onToggle={() => {}} />)
  expect(screen.getByText('Pokémon Emerald')).toBeInTheDocument()
  expect(screen.getByText('Game Boy Advance')).toBeInTheDocument()
  expect(screen.getByText('25%')).toBeInTheDocument()
  expect(screen.getByText('20/80 achievements')).toBeInTheDocument()
  expect(screen.getByText('150/600 pts')).toBeInTheDocument()
})







test('a mastered game reads 100%', () => {
  render(<RaGameItem game={game({ NumAchieved: 80, NumAchievedHardcore: 80 })} expanded={false} onToggle={() => {}} />)
  expect(screen.getByText('100%')).toBeInTheDocument()
})

test('a game with no achievements shows no progress', () => {
  render(<RaGameItem game={game({ NumPossibleAchievements: 0 })} expanded={false} onToggle={() => {}} />)
  expect(screen.queryByText(/%$/)).not.toBeInTheDocument()
})

describe('RA hours', () => {
  const rows = (ids: number[]) =>
    render(
      <RaPlaytimeProvider>
        {ids.map((id) => (
          <RaGameItem key={id} game={game({ GameID: id, Title: `Game ${id}` })} expanded={false} onToggle={() => {}} />
        ))}
      </RaPlaytimeProvider>,
    )

  beforeEach(() => {
    ;(useSession as jest.Mock).mockReturnValue({ data: { user: { id: 'rh1', raLinked: true } }, status: 'authenticated', update: jest.fn() })
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ total: 12300, games: { '1': 12300, '2': 0 } }) })
  })

  test('a row shows the hours the one shared read holds, and none for 0 or a game it does not know', async () => {
    rows([1, 2, 3])
    expect(await screen.findByText('205 h')).toBeInTheDocument()
    expect(screen.getAllByText(/ h$/)).toHaveLength(1)
    expect(global.fetch).toHaveBeenCalledTimes(1)
  })

  test("someone else's profile shows no hours and reads nothing", () => {
    ;(useSubject as jest.Mock).mockReturnValue('other')
    rows([1])
    expect(screen.queryByText(/ h$/)).not.toBeInTheDocument()
    expect(global.fetch).not.toHaveBeenCalled()
  })
})
