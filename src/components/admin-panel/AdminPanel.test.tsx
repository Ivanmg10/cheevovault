jest.mock('./admin-psn-accounts/AdminPsnAccounts', () => ({ __esModule: true, default: () => <p>psn tab</p> }))
jest.mock('./admin-rankings/AdminRankings', () => ({ __esModule: true, default: () => <p>rankings tab</p> }))
jest.mock('./admin-action-log/AdminActionLog', () => ({ __esModule: true, default: () => <p>log tab</p> }))
jest.mock('@/lib/notify', () => ({ notify: { success: jest.fn(), error: jest.fn() } }))
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import AdminPanel from './AdminPanel'
import { useSession } from 'next-auth/react'
import { en } from '@/translations/en'
import { notify } from '@/lib/notify'

jest.mock('./AdminCreateUserModal', () => ({ __esModule: true, default: () => null }))
jest.mock('./AdminEditUserModal', () => ({ __esModule: true, default: () => null }))
jest.mock('next/image', () => ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />)

const USERS = [
  { id: 3, username: 'ivanxmarine', email: 'hi@test.com', admin: true, rausername: 'PalmeraMiami', steamusername: 'Palmera' },
  { id: 11, username: 'papucarrot', email: 'papu@test.com', admin: false, rausername: null, steamusername: null },
]

beforeEach(() => {
  jest.clearAllMocks()
  ;(useSession as jest.Mock).mockReturnValue({ data: { user: { id: '3' } } })
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(USERS) })
})

test('the sections are tabs, the users first; one tab shows at a time', async () => {
  render(<AdminPanel />)
  await screen.findByText('ivanxmarine')
  const tabs = screen.getAllByRole('tab').map((t) => t.textContent)
  expect(tabs).toEqual(['Users2', 'PlayStation', 'Rankings', 'Log'])
  expect(screen.getByRole('tab', { name: /Users/ })).toHaveAttribute('aria-selected', 'true')
  expect(screen.queryByText('psn tab')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('tab', { name: 'PlayStation' }))
  expect(screen.getByText('psn tab')).toBeInTheDocument()
  expect(screen.queryByText('ivanxmarine')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab', { name: 'Rankings' }))
  expect(screen.getByText('rankings tab')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab', { name: 'Log' }))
  expect(screen.getByText('log tab')).toBeInTheDocument()
  expect(screen.queryByRole('tab', { name: /Xbox/ })).not.toBeInTheDocument()
})

test('opens on the tab it is told to (the warning strip goes to PlayStation)', async () => {
  render(<AdminPanel initialTab="psn" />)
  expect(await screen.findByText('psn tab')).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: 'PlayStation' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.queryByText('ivanxmarine')).not.toBeInTheDocument()
})

test('the toolbar is in the tab, not stuck inside the scrolling body', async () => {
  render(<AdminPanel />)
  await screen.findByText('ivanxmarine')
  const search = screen.getByRole('searchbox', { name: 'Search users' })
  expect(search.closest('[class*="sticky"]')).toBeNull()
  expect(screen.getByRole('button', { name: 'New user' }).closest('[role="tabpanel"]')).not.toBeNull()
})

test('lists every user once loaded', async () => {
  render(<AdminPanel />)
  expect(await screen.findByText('ivanxmarine')).toBeInTheDocument()
  expect(screen.getByText('papucarrot')).toBeInTheDocument()
})

test('the search box filters by name, email, id or linked account', async () => {
  render(<AdminPanel />)
  await screen.findByText('ivanxmarine')
  const search = screen.getByRole('searchbox', { name: 'Search users' })

  fireEvent.change(search, { target: { value: 'papu@test' } })
  expect(screen.queryByText('ivanxmarine')).not.toBeInTheDocument()
  expect(screen.getByText('papucarrot')).toBeInTheDocument()

  fireEvent.change(search, { target: { value: 'palmera' } })
  expect(screen.getByText('ivanxmarine')).toBeInTheDocument()

  fireEvent.change(search, { target: { value: '11' } })
  expect(screen.getByText('papucarrot')).toBeInTheDocument()
})

test('says so when nothing matches', async () => {
  render(<AdminPanel />)
  await screen.findByText('ivanxmarine')
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search users' }), { target: { value: 'zzz' } })
  expect(screen.getByText('No users match that search')).toBeInTheDocument()
})

test('reports a failed load', async () => {
  ;(global.fetch as jest.Mock).mockResolvedValue({ ok: false })
  render(<AdminPanel />)
  await waitFor(() => expect(screen.getByText('Failed to load users')).toBeInTheDocument())
})

describe('deleting a user', () => {
  async function openConfirm() {
    render(<AdminPanel />)
    await screen.findByText('papucarrot')
    fireEvent.click(screen.getByRole('button', { name: 'Delete papucarrot' }))
  }

  test('asks first, then removes the user from the list', async () => {
    await openConfirm()
    expect(await screen.findByText(/Delete papucarrot and everything they own/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete user' }))
    await waitFor(() => expect(screen.queryByText('papucarrot')).not.toBeInTheDocument())
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/users?id=11', { method: 'DELETE' })
    expect(screen.getByText('ivanxmarine')).toBeInTheDocument()
  })

  test('cancelling keeps the user', async () => {
    await openConfirm()
    fireEvent.click(screen.getByRole('button', { name: en.groups.cancel }))
    expect(screen.getByText('papucarrot')).toBeInTheDocument()
    expect(global.fetch).toHaveBeenCalledTimes(1)
  })

  test('a refused delete says why and keeps the user', async () => {
    ;(global.fetch as jest.Mock).mockImplementation((url: string, init?: { method?: string }) =>
      init?.method === 'DELETE'
        ? Promise.resolve({ ok: false, json: () => Promise.resolve({ error: 'Cannot delete your own account' }) })
        : Promise.resolve({ ok: true, json: () => Promise.resolve(USERS) }),
    )
    await openConfirm()
    fireEvent.click(screen.getByRole('button', { name: 'Delete user' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot delete your own account')
    expect(screen.getByText('papucarrot')).toBeInTheDocument()
  })
})

describe('the unlock', () => {
  const locked = () => {
    const body = { error: 'reauth-required' }
    return { ok: false, status: 403, json: () => Promise.resolve(body), clone: () => ({ json: () => Promise.resolve(body) }) }
  }

  test('until the panel is unlocked, nobody is listed and it asks for the password', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValue(locked())
    render(<AdminPanel />)
    expect(await screen.findByLabelText('Your password')).toBeInTheDocument()
    expect(screen.queryByText('ivanxmarine')).not.toBeInTheDocument()
    expect(screen.queryByRole('searchbox', { name: 'Search users' })).not.toBeInTheDocument()
  })

  test('the right password unlocks it and the users load', async () => {
    ;(global.fetch as jest.Mock)
      .mockResolvedValueOnce(locked())
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ ok: true }) })
      .mockResolvedValue({ ok: true, json: () => Promise.resolve(USERS) })
    render(<AdminPanel />)
    fireEvent.change(await screen.findByLabelText('Your password'), { target: { value: 'secret12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }))

    expect(await screen.findByText('ivanxmarine')).toBeInTheDocument()
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/unlock', expect.objectContaining({ method: 'POST' }))
  })

  test('Lock ends the unlock and hides everyone again', async () => {
    render(<AdminPanel />)
    await screen.findByText('ivanxmarine')
    fireEvent.click(screen.getByRole('button', { name: 'Lock' }))

    expect(await screen.findByLabelText('Your password')).toBeInTheDocument()
    expect(screen.queryByText('ivanxmarine')).not.toBeInTheDocument()
    expect(global.fetch).toHaveBeenCalledWith('/api/admin/unlock', { method: 'DELETE' })
  })
})

test('deleting a user says who went', async () => {
  render(<AdminPanel />)
  await screen.findByText('papucarrot')
  ;(global.fetch as jest.Mock).mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ ok: true }) })
  fireEvent.click(screen.getByRole('button', { name: 'Delete papucarrot' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Delete user' }))
  await waitFor(() => expect(notify.success).toHaveBeenCalledWith('papucarrot deleted'))
})
