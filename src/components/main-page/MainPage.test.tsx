jest.mock('@/components/main-page/main-page-profile/MainPageProfile', () => ({
  __esModule: true,
  default: () => <div data-testid="profile">Profile</div>,
}))

jest.mock('@/components/main-page/main-page-pinned-games/MainPagePinnedGames', () => ({
  __esModule: true,
  default: () => <div data-testid="pinned-games">PinnedGames</div>,
}))

jest.mock('@/components/connect-accounts/ConnectAccounts', () => ({
  __esModule: true,
  default: () => <div data-testid="connect">NoRa</div>,
}))

jest.mock('@/components/main-page/main-page-without-ra/MainPageWithoutRa', () => ({
  __esModule: true,
  default: () => <div data-testid="steam-only">SteamOnly</div>,
}))

jest.mock('@/components/main-page/main-page-skeleton/MainPageSkeleton', () => ({
  __esModule: true,
  default: () => <div data-testid="loading">Loading</div>,
}))

jest.mock('@/components/main-page/main-page-charts/MainPageCharts', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('@/components/recently-played-feed/RecentlyPlayedFeed', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('@/components/main-page/main-page-profile-fold/MainPageProfileFold', () => ({
  __esModule: true,
  default: ({ open, onToggle, controls }: { open: boolean; onToggle: () => void; controls: string }) => (
    <button type="button" aria-expanded={open} aria-controls={controls} onClick={onToggle}>fold</button>
  ),
}))

jest.mock('@/context/MainViewContext', () => ({
  useMainView: () => ({ view: 'pinned' }),
  MainViewProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

jest.mock('@/hooks/useSessionRecovery', () => ({ useSessionRecovery: jest.fn() }))

import { fireEvent, render, screen } from '@testing-library/react'
import * as auth from '@/hooks/useAuthSession'
import { useSessionRecovery } from '@/hooks/useSessionRecovery'
import MainPage from './MainPage'
import { useSession } from 'next-auth/react'

test('renders profile when authenticated with raUser', () => {
  ;(useSession as jest.Mock).mockReturnValue({
    status: 'authenticated',
    data: { user: { raUser: { User: 'Ivan' }, rausername: 'Ivan', raLinked: true } },
  })
  render(<MainPage />)
  expect(screen.getByTestId('profile')).toBeInTheDocument()
  expect(screen.queryByTestId('loading')).not.toBeInTheDocument()
  expect(useSessionRecovery).toHaveBeenLastCalledWith(false)
})

test('holds the skeleton during recovery when the browser lost the session', () => {
  const session = jest.spyOn(auth, 'useAuthSession').mockReturnValue({
    status: 'unauthenticated', data: null, update: jest.fn(),
  })
  render(<MainPage />)
  expect(screen.getByTestId('loading')).toBeInTheDocument()
  expect(useSessionRecovery).toHaveBeenLastCalledWith(true)
  session.mockRestore()
})

test('renders the pinned games section when view is "pinned"', () => {
  ;(useSession as jest.Mock).mockReturnValue({
    status: 'authenticated',
    data: { user: { raUser: { User: 'Ivan' }, rausername: 'Ivan', raLinked: true } },
  })
  render(<MainPage />)
  expect(screen.getByTestId('pinned-games')).toBeInTheDocument()
})

test('shows the page skeleton, not a full-screen loader, while the session loads', () => {
  ;(useSession as jest.Mock).mockReturnValue({ status: 'loading', data: null })
  render(<MainPage />)
  expect(screen.getByTestId('loading')).toBeInTheDocument()
})

test('renders NoRa page when authenticated but no raUser', () => {
  ;(useSession as jest.Mock).mockReturnValue({
    status: 'authenticated',
    data: { user: {} },
  })
  render(<MainPage />)
  expect(screen.getByTestId('connect')).toBeInTheDocument()
})

test('renders the Steam-only page when Steam is linked but RA is not', () => {
  ;(useSession as jest.Mock).mockReturnValue({
    status: 'authenticated',
    data: { user: { steamid: '76561198000000000' } },
  })
  render(<MainPage />)
  expect(screen.getByTestId('steam-only')).toBeInTheDocument()
  expect(screen.queryByTestId('connect')).not.toBeInTheDocument()
})

test('keeps the full RA page when both accounts are linked', () => {
  ;(useSession as jest.Mock).mockReturnValue({
    status: 'authenticated',
    data: { user: { raUser: { User: 'Ivan' }, rausername: 'Ivan', raLinked: true, steamid: '76561198000000000' } },
  })
  render(<MainPage />)
  expect(screen.getByTestId('profile')).toBeInTheDocument()
  expect(screen.queryByTestId('steam-only')).not.toBeInTheDocument()
})

test('a session refresh does not swap the page back to the skeleton', () => {
  ;(useSession as jest.Mock).mockReturnValue({ status: 'loading', data: { user: { name: 'Ivan', rausername: 'Ivan' } } })
  render(<MainPage />)
  expect(screen.queryByTestId('loading')).not.toBeInTheDocument()
})

test('on a phone (#134) or a screen held sideways (#115) the profile column starts folded and the fold line opens it; elsewhere it is never hidden', () => {
  ;(useSession as jest.Mock).mockReturnValue({
    status: 'authenticated',
    data: { user: { raUser: { User: 'Ivan' }, rausername: 'Ivan', raLinked: true } },
  })
  render(<MainPage />)
  const fold = screen.getByRole('button', { name: 'fold' })
  const column = document.getElementById(fold.getAttribute('aria-controls')!)!
  expect(column).toContainElement(screen.getByTestId('profile'))
  expect(column).toHaveClass('max-sm:hidden', 'max-lg:short:hidden')
  expect(column.className).not.toMatch(/(^|\s)hidden/)
  fireEvent.click(fold)
  expect(fold).toHaveAttribute('aria-expanded', 'true')
  expect(column).not.toHaveClass('max-sm:hidden')
  expect(column).not.toHaveClass('max-lg:short:hidden')
})
