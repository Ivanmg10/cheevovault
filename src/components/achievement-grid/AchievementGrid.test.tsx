import { render, screen, act, fireEvent } from '@testing-library/react'
import { AchievementGrid } from './AchievementGrid'
import { RetroAchievement } from '@/types/types'
import { useSession } from 'next-auth/react'

jest.mock('@/components/achievement-modal/AchievementModal', () => ({
  __esModule: true,
  default: ({ achievement, onClose }: { achievement: RetroAchievement; onClose: () => void }) => (
    <div data-testid="achievement-modal">
      <span>{achievement.Title}</span>
      <button onClick={onClose}>close</button>
    </div>
  ),
}))

global.fetch = jest.fn()

const earnedAchievement: RetroAchievement = {
  ID: 1,
  NumAwarded: 10,
  NumAwardedHardcore: 5,
  Title: 'First blood',
  Description: 'Earn your first point',
  Points: 10,
  TrueRatio: 10,
  Author: 'someone',
  AuthorULID: 'a',
  DateModified: '2024-01-01',
  DateCreated: '2024-01-01',
  BadgeName: 'badge1',
  DisplayOrder: 0,
  MemAddr: '0x00',
  Type: 'progression',
  DateEarned: '2024-02-01',
  DateEarnedHardcore: '2024-02-01',
}

const unearnedAchievement: RetroAchievement = {
  ...earnedAchievement,
  ID: 2,
  Title: 'Second win',
  Type: null,
  DateEarned: null,
  DateEarnedHardcore: null,
}

beforeEach(() => {
  jest.clearAllMocks()
  ;(fetch as jest.Mock).mockImplementation((url: string) => {
    if (url.includes('/api/favorites')) {
      return Promise.resolve({ ok: true, json: async () => [] })
    }
    return Promise.resolve({ ok: true, json: async () => ({}) })
  })
})

test('renders a total-based skeleton when there are no achievements yet', () => {
  const { container } = render(
    <AchievementGrid achievements={[]} total={5} gameId={1} gameTitle="Game" numDistinctPlayers={1} />,
  )
  expect(container.querySelectorAll('.animate-pulse').length).toBe(5)
})

test('renders the badge grid once achievements are provided', async () => {
  jest.useFakeTimers()
  render(
    <AchievementGrid
      achievements={[earnedAchievement, unearnedAchievement]}
      total={2}
      gameId={1}
      gameTitle="Game"
      numDistinctPlayers={3}
    />,
  )
  await act(async () => {
    jest.advanceTimersByTime(1500)
  })
  expect(screen.getByRole('button', { name: /First blood/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Second win/ })).toBeInTheDocument()
  jest.useRealTimers()
})

test('fetches favorited achievements for the game', () => {
  ;(useSession as jest.Mock).mockReturnValue({ status: 'authenticated', data: { user: { id: '1' } } })
  render(
    <AchievementGrid achievements={[earnedAchievement]} total={1} gameId={7} gameTitle="Game" numDistinctPlayers={1} />,
  )
  expect(fetch).toHaveBeenCalledWith('/api/favorites?source=ra&gameId=7')
})

test('opens the achievement modal on click', async () => {
  jest.useFakeTimers()
  render(
    <AchievementGrid achievements={[earnedAchievement]} total={1} gameId={1} gameTitle="Game" numDistinctPlayers={1} />,
  )
  await act(async () => {
    jest.advanceTimersByTime(1500)
  })
  jest.useRealTimers()

  fireEvent.click(screen.getByRole('button', { name: /First blood/ }))
  expect(await screen.findByTestId('achievement-modal')).toBeInTheDocument()

  fireEvent.click(screen.getByText('close'))
  expect(screen.queryByTestId('achievement-modal')).not.toBeInTheDocument()
})

test('shows a tooltip with type badge after hovering', async () => {
  jest.useFakeTimers()
  render(
    <AchievementGrid achievements={[earnedAchievement]} total={1} gameId={1} gameTitle="Game" numDistinctPlayers={1} />,
  )
  await act(async () => {
    jest.advanceTimersByTime(1500)
  })

  const badge = screen.getByRole('button', { name: /First blood/ })
  fireEvent.mouseEnter(badge, { clientX: 10, clientY: 20 })
  act(() => {
    jest.advanceTimersByTime(450)
  })
  expect(screen.getByText('Earn your first point')).toBeInTheDocument()

  fireEvent.mouseLeave(badge)
  jest.useRealTimers()
})

test('a new array of the same achievements does not send the grid back to its skeleton', () => {
  jest.useFakeTimers()
  const props = { total: 2, gameId: 1, gameTitle: 'G', numDistinctPlayers: 10 }
  const { rerender, container } = render(<AchievementGrid achievements={[earnedAchievement, unearnedAchievement]} {...props} />)
  act(() => {
    jest.advanceTimersByTime(1500)
  })
  expect(container.querySelector('.animate-pulse')).toBeNull()
  // The parent re-renders and hands over a fresh array with the same badges.
  rerender(<AchievementGrid achievements={[{ ...earnedAchievement }, { ...unearnedAchievement }]} {...props} />)
  expect(container.querySelector('.animate-pulse')).toBeNull()
  jest.useRealTimers()
})

test('a missable not yet earned is marked in red, and the grid says how many are left', async () => {
  jest.useFakeTimers()
  const missable = { ...unearnedAchievement, ID: 3, Title: 'Last chance', Type: 'missable' }
  const earnedMissable = { ...earnedAchievement, ID: 4, Title: 'Kept it', Type: 'missable' }
  render(
    <AchievementGrid achievements={[earnedAchievement, missable, earnedMissable]} total={3} gameId={1} gameTitle="Game" numDistinctPlayers={3} />,
  )
  await act(async () => {
    jest.advanceTimersByTime(1500)
  })
  const marked = screen.getByRole('button', { name: /Last chance/ })
  expect(marked).toHaveClass('ring-danger')
  expect(marked).toHaveAccessibleName(/Missable/)
  expect(screen.getByRole('button', { name: /Kept it/ })).not.toHaveClass('ring-danger')
  expect(screen.getByText('Missable left: 1')).toBeInTheDocument()
  jest.useRealTimers()
})

test('no missables left, no warning', async () => {
  jest.useFakeTimers()
  render(<AchievementGrid achievements={[earnedAchievement, unearnedAchievement]} total={2} gameId={1} gameTitle="Game" numDistinctPlayers={3} />)
  await act(async () => {
    jest.advanceTimersByTime(1500)
  })
  expect(screen.queryByText(/Missable left/)).not.toBeInTheDocument()
  jest.useRealTimers()
})

test('the 56 px grid keeps the missable mark without repeating the count', () => {
  const props = { total: 1, gameId: 1, gameTitle: 'Game', numDistinctPlayers: 3, grid: {} }
  const { container, rerender } = render(<AchievementGrid {...props} badgeSize={56} achievements={[]} />)
  const checkSkeleton = () => {
    const tile = container.querySelector('.animate-pulse')
    expect(tile).toHaveClass('w-14', 'h-14')
    expect(tile?.parentElement).toHaveClass('content-start', 'gap-x-1.5', 'gap-y-2')
  }
  checkSkeleton()
  const missable = { ...unearnedAchievement, Type: 'missable' }
  rerender(<AchievementGrid {...props} badgeSize={56} achievements={[missable]} />)
  checkSkeleton()
  expect(screen.queryByText(/Missable left/)).toBeNull()
  expect(container.querySelector('button .bg-danger')).toHaveAttribute('aria-hidden', 'true')
})
