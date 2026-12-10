jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/serverLanguage', () => ({ serverLanguage: jest.fn().mockResolvedValue('es') }))
jest.mock('next-auth', () => ({ getServerSession: jest.fn() }))
jest.mock('next/navigation', () => ({ redirect: jest.fn() }))

jest.mock('@/components/main-footer/MainFooter', () => ({
  __esModule: true,
  default: () => <footer data-testid="footer">Footer</footer>,
}))

jest.mock('@/components/main-header/MainHeader', () => ({
  __esModule: true,
  default: () => <header data-testid="header">Header</header>,
}))

jest.mock('@/components/navigation-progress/NavigationProgress', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('@/components/psn-admin-alert/PsnAdminAlert', () => ({
  __esModule: true,
  default: () => <div data-testid="psn-alert" />,
}))

jest.mock('@/components/ra-user-refresher/RaUserRefresher', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('@/components/main-providers/MainProviders', () => ({
  MainProviders: ({ children, wrapPreview }: { children: React.ReactNode; wrapPreview?: boolean }) => <div data-testid="providers" data-wrap-preview={String(wrapPreview)}>{children}</div>,
}))

import { render, screen } from '@testing-library/react'
import MainLayout from './layout'
import { getServerSession } from 'next-auth'

beforeEach(() => (getServerSession as jest.Mock).mockResolvedValue({ user: {} }))

test('renders children and footer', async () => {
  const layout = await MainLayout({ children: <p>Page Content</p> })
  render(layout as React.ReactElement)
  expect(screen.getByText('Page Content')).toBeInTheDocument()
  expect(screen.getByTestId('footer')).toBeInTheDocument()
  // The admin's PlayStation warning floats over every signed-in page.
  expect(screen.getByTestId('psn-alert')).toBeInTheDocument()
})

test('signed out it renders the page bare, for the landing to stand alone', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const layout = await MainLayout({ children: <p>Landing</p> })
  render(layout as React.ReactElement)
  expect(screen.getByText('Landing')).toBeInTheDocument()
  expect(screen.queryByTestId('header')).not.toBeInTheDocument()
  expect(screen.queryByTestId('psn-alert')).not.toBeInTheDocument()
  expect(screen.queryByTestId('footer')).not.toBeInTheDocument()
})

test('hands the wrap preview flag to the providers, so the way in knows it without a request', async () => {
  process.env.WRAP_PREVIEW = 'true'
  render((await MainLayout({ children: <p>x</p> })) as React.ReactElement)
  expect(screen.getByTestId('providers')).toHaveAttribute('data-wrap-preview', 'true')
  delete process.env.WRAP_PREVIEW
  render((await MainLayout({ children: <p>y</p> })) as React.ReactElement)
  expect(screen.getAllByTestId('providers')[1]).toHaveAttribute('data-wrap-preview', 'false')
})
