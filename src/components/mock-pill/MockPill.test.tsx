/** @jest-environment-options {"url":"http://127.0.0.1:3100/"} */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useMockPersona } from '@/hooks/useMockPersona'
import MockPill from './MockPill'
import MockPillSlot from './MockPillSlot'

jest.mock('@/hooks/useMockPersona')

const current = { username: 'admin', password: 'fake', color: 'warning', label: 'Admin', landing: '/' }
const choose = jest.fn()
const state = {
  current, choose, busy: false, error: false,
  personas: [current, { ...current, username: 'new', color: 'success' },
    { username: 'signed-out', label: 'Signed out (landing and sign-in)', color: 'text-secondary', landing: '/' }],
}

beforeEach(() => {
  jest.mocked(useMockPersona).mockClear()
  jest.mocked(useMockPersona).mockReturnValue(state)
})

test('localhost redirects the full URL before mounting the persona hook', () => {
  const replace = jest.fn()
  const location = { hostname: 'localhost', href: 'http://localhost:3210/authPage?next=%2Fgames#login', replace }
  render(<MockPill location={location} />)
  expect(replace).toHaveBeenCalledWith('http://127.0.0.1:3210/authPage?next=%2Fgames#login')
  expect(useMockPersona).not.toHaveBeenCalled()
})

test('the slot stays empty outside the mock', () => {
  expect(render(<MockPillSlot />).container).toBeEmptyDOMElement()
})

test('opens a radio menu and switches persona', () => {
  render(<MockPill />)
  const button = screen.getByRole('button', { name: 'Mock mode, viewing as admin' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(button).toHaveAttribute('aria-haspopup', 'menu')
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getAllByRole('menuitemradio')).toHaveLength(3)
  expect(screen.getByRole('menuitemradio', { checked: true })).toHaveTextContent('admin')
  expect(screen.getByText('Signed out')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('menuitemradio', { name: /new/ }))
  expect(choose).toHaveBeenCalledWith('new')
})

test('arrow keys wrap through the options and Escape returns focus', () => {
  render(<MockPill />)
  const button = screen.getByRole('button')
  fireEvent.click(button)
  const rows = screen.getAllByRole('menuitemradio')
  rows[0].focus()
  fireEvent.keyDown(rows[0], { key: 'ArrowUp' })
  expect(rows[2]).toHaveFocus()
  fireEvent.keyDown(rows[2], { key: 'ArrowDown' })
  expect(rows[0]).toHaveFocus()
  fireEvent.keyDown(rows[0], { key: 'Escape' })
  expect(button).toHaveFocus()
})

test('unknown colors fall back to warning and switching blocks more choices', () => {
  jest.mocked(useMockPersona).mockReturnValue({ ...state, busy: true, current: { ...current, color: 'unknown' } })
  render(<MockPill />)
  expect(screen.getByText('Mock').closest('.ring-1')).toHaveClass('ring-warning/70')
  fireEvent.click(screen.getByRole('button'))
  expect(screen.getByRole('menuitemradio', { checked: true })).toBeDisabled()
})

test('Escape and outside clicks dismiss the menu with its error', () => {
  jest.mocked(useMockPersona).mockReturnValue({ ...state, error: true })
  render(<MockPill />)
  const button = screen.getByRole('button')
  fireEvent.click(button)
  expect(screen.getByRole('alert')).toBeInTheDocument()
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('menu')).toBeNull()
  fireEvent.click(button)
  fireEvent.mouseDown(document.body)
  expect(screen.queryByRole('menu')).toBeNull()
})

test('keeps a single mock prefix across title updates', async () => {
  document.title = 'Home'
  const { unmount } = render(<MockPill />)
  expect(document.title).toBe('[mock] Home')
  document.title = 'Games'
  await waitFor(() => expect(document.title).toBe('[mock] Games'))
  unmount()
  expect(document.title).toBe('Games')
})
