jest.mock('@/hooks/usePsnAdminAlerts', () => ({ usePsnAdminAlerts: jest.fn() }))

import { render, screen, fireEvent } from '@testing-library/react'
import PsnAdminAlert from './PsnAdminAlert'
import { usePsnAdminAlerts } from '@/hooks/usePsnAdminAlerts'
import { forgetUnsavedValues } from '@/hooks/useStorageValue'
import { en } from '@/translations/en'
import type { PsnAdminProblem } from '@/lib/psnAdminAlerts'

const DAY = Date.UTC(2026, 11, 3)
const quarantined: PsnAdminProblem = { env: null, label: 'pool-1', kind: 'quarantined' }
const soon: PsnAdminProblem = { env: 'PRO', label: 'pool-2', kind: 'npsso', daysLeft: 3, expiresAt: DAY }

const problems = (list: PsnAdminProblem[]) => (usePsnAdminAlerts as jest.Mock).mockReturnValue(list)

beforeEach(() => {
  localStorage.clear()
  forgetUnsavedValues()
  problems([])
})

test('nothing to say, nothing shown (and a non-admin has no problems to read)', () => {
  render(<PsnAdminAlert />)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('a line per problem, each with its way to the PlayStation tab of the panel', () => {
  problems([quarantined, soon])
  render(<PsnAdminAlert />)
  const alert = screen.getByRole('alert')
  expect(alert).toHaveTextContent('pool-1 is quarantined. Sony refused its session and PlayStation is not being read.')
  expect(alert).toHaveTextContent("pool-2's NPSSO expires in 3 days, on Dec 3.")
  const links = screen.getAllByRole('link', { name: en.psnAlert.renew })
  expect(links).toHaveLength(2)
  for (const l of links) expect(l.getAttribute('href')).toBe('/user?admin=psn')
})

test('says where it is wrong when it is not this deployment: pre, production, or nothing for the local one', () => {
  problems([{ ...quarantined, env: 'PRE' }, { ...quarantined, label: 'pool-3', env: 'PRO' }, { ...quarantined, label: 'pool-4' }])
  render(<PsnAdminAlert />)
  const lines = screen.getAllByRole('paragraph')
  expect(lines[0]).toHaveTextContent(`${en.psnAlert.onPre} pool-1`)
  expect(lines[1]).toHaveTextContent(`${en.psnAlert.onPro} pool-3`)
  expect(lines[2].textContent).toMatch(/^pool-4 is quarantined/)
})

test('an NPSSO that dies today says so, without counting days', () => {
  problems([{ env: null, label: 'pool-1', kind: 'npsso', daysLeft: 0, expiresAt: DAY }])
  render(<PsnAdminAlert />)
  expect(screen.getByRole('alert')).toHaveTextContent("pool-1's NPSSO expires today.")
})

test('one day is singular', () => {
  problems([{ ...soon, daysLeft: 1 }])
  render(<PsnAdminAlert />)
  expect(screen.getByRole('alert')).toHaveTextContent('expires in 1 day, on')
})

test('the X hides it for those problems, and a different set shows it again', () => {
  problems([quarantined])
  const { rerender } = render(<PsnAdminAlert />)
  fireEvent.click(screen.getByRole('button', { name: en.psnAlert.close }))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  // The same set is still closed, in another render; a new problem is not.
  rerender(<PsnAdminAlert />)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  problems([quarantined, soon])
  rerender(<PsnAdminAlert />)
  expect(screen.getByRole('alert')).toBeInTheDocument()
})

test('an NPSSO that expires on another date is another problem: it shows again once renewed to a nearer date', () => {
  problems([soon])
  const { rerender } = render(<PsnAdminAlert />)
  fireEvent.click(screen.getByRole('button', { name: en.psnAlert.close }))
  problems([{ ...soon, daysLeft: 2, expiresAt: DAY - 86_400_000 }])
  rerender(<PsnAdminAlert />)
  expect(screen.getByRole('alert')).toBeInTheDocument()
})
