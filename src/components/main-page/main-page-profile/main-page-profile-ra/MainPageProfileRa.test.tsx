import { render, screen } from '@testing-library/react'
import MainPageProfileRa from './MainPageProfileRa'
import { SubjectContext } from '@/context/SubjectContext'

jest.mock('@/hooks/useUserRank', () => ({ useUserRank: () => ({ rank: { Rank: 42 }, isLoading: false }) }))

const mockUser = {
  ID: 1,
  User: 'IvanXMarine',
  ULID: 'ulid123',
  UserPic: '/UserPic/user.png',
  RichPresenceMsg: 'Playing level 1',
  TotalPoints: 272,
  TotalSoftcorePoints: 2202,
  TotalTruePoints: 951,
  MemberSince: '2023-01-01',
  Motto: '',
  Permissions: 1,
  ContribCount: 0,
  ContribYield: 0,
  LastGameID: 19010,
  Untracked: 0,
  UserWallActive: 1,
}

const mockGame = { ID: 19010, Title: 'Sly Cooper', ImageIcon: '/icon.png', ConsoleName: 'PS2' } as never

test('renders user info when user present', () => {
  render(<MainPageProfileRa user={mockUser} game={mockGame} recentAchievements={[]} />)
  expect(screen.getByText('IvanXMarine')).toBeInTheDocument()
  expect(screen.getByText('Hardcore points')).toBeInTheDocument()
  expect(screen.getByText(/Playing level 1/)).toBeInTheDocument()
})

test('the connect link fills the column when there is no user', () => {
  render(<MainPageProfileRa user={null} game={null} recentAchievements={[]} />)
  const link = screen.getByRole('link', { name: 'Connect RetroAchievements' })
  expect(link).toHaveAttribute('href', '/user')
  expect(link).toHaveClass('flex-1', 'flex', 'items-center', 'justify-center', 'text-center')
})

test('renders without UserPic', () => {
  render(<MainPageProfileRa user={{ ...mockUser, UserPic: undefined as never }} game={mockGame} recentAchievements={[]} />)
  expect(screen.getByText('IvanXMarine')).toBeInTheDocument()
})

test('keeps the recent achievements block visible with an empty state instead of collapsing when there is none', () => {
  render(<MainPageProfileRa user={mockUser} game={mockGame} recentAchievements={[]} achievementsLoading={false} />)
  expect(screen.getByText('Recent achievements')).toBeInTheDocument()
  expect(screen.getByText('No achievements earned yet')).toBeInTheDocument()
})

test('on someone\'s page the recent achievements are not drawn: their page lists them itself (#130)', () => {
  render(
    <SubjectContext.Provider value="someone">
      <MainPageProfileRa user={mockUser} game={mockGame} recentAchievements={[]} achievementsLoading={false} />
    </SubjectContext.Provider>,
  )
  expect(screen.queryByText('Recent achievements')).not.toBeInTheDocument()
})

test('my RetroRatio follows the global rank in the header', () => {
  render(<MainPageProfileRa user={mockUser} game={mockGame} recentAchievements={[]} />)
  const rank = screen.getByText('Global rank #42', { selector: 'span.whitespace-nowrap' })
  expect(screen.getByText('RetroRatio 3.50', { selector: 'span.whitespace-nowrap' })).toBeInTheDocument()
  expect(rank.parentElement).toHaveTextContent(/Global rank #42, RetroRatio 3\.50$/)
})

test('another player’s header omits RetroRatio', () => {
  render(
    <SubjectContext.Provider value="someone">
      <MainPageProfileRa user={mockUser} game={mockGame} recentAchievements={[]} />
    </SubjectContext.Provider>,
  )
  expect(screen.getByText(/Global rank/).parentElement).not.toHaveTextContent('RetroRatio')
})

test('my header omits an undefined RetroRatio', () => {
  render(<MainPageProfileRa user={{ ...mockUser, TotalPoints: 0 }} game={mockGame} recentAchievements={[]} />)
  expect(screen.queryByText(/RetroRatio/)).not.toBeInTheDocument()
})

test('what RA says the player is doing is its own line under the game, not part of the "Playing now" label', () => {
  render(<MainPageProfileRa user={mockUser} game={mockGame} recentAchievements={[]} />)
  expect(screen.getByText('Playing now')).toBeInTheDocument()
  expect(screen.getByText('Playing level 1')).toHaveClass('line-clamp-2')
})
