import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { buildWrapView } from '@/utils/wrapView'
import WrapShareDialog from './WrapShareDialog'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))

const view = buildWrapView(wrapSnapshot(), 'UTC')
const fetchMock = jest.fn()

function setNavigator(canShare: unknown) {
  Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true, writable: true })
  Object.defineProperty(navigator, 'share', { value: jest.fn(), configurable: true, writable: true })
}

beforeEach(() => {
  jest.restoreAllMocks()
  fetchMock.mockReset()
  global.fetch = fetchMock as unknown as typeof fetch
  URL.createObjectURL = jest.fn(() => 'blob:png')
  URL.revokeObjectURL = jest.fn()
  setNavigator(undefined)
})

const open = () => render(<WrapShareDialog view={view} isOpen onClose={jest.fn()} />)

test('is a dialog named for the image, with a tick per pick the wrap has data for', () => {
  open()
  expect(screen.getByRole('dialog', { name: 'Your year in one image' })).toBeInTheDocument()
  expect(screen.getAllByRole('checkbox').map((c) => c.closest('label')?.textContent)).toEqual([
    'Achievements of the year',
    'Your game of the yearWith its cover',
    'Games at 100 %Covers from all your platforms',
    'Your longest streak',
    'The rarest of your year',
    'By platform',
    'RetroAchievementsHardcore and RetroRatio',
    'PlayStationTrophies by grade',
    'SteamPerfect games and average rarity',
    'Your style',
    'Your usernameOtherwise only cheevovault.com',
  ])
})

test('starts with the canvas\'s ticks', () => {
  open()
  const on = screen.getAllByRole('checkbox').filter((c) => (c as HTMLInputElement).checked).map((c) => c.closest('label')?.textContent)
  expect(on).toEqual(['Achievements of the year', 'Your game of the yearWith its cover', 'Games at 100 %Covers from all your platforms', 'Your longest streak', 'Your usernameOtherwise only cheevovault.com'])
})

test('the fifth block cannot be ticked, and the last tick stays', () => {
  open()
  expect(screen.getByRole('checkbox', { name: /The rarest of your year/ })).toBeDisabled()
  expect(screen.getByRole('checkbox', { name: /Your username/ })).not.toBeDisabled()
  fireEvent.click(screen.getByRole('checkbox', { name: /Your longest streak/ }))
  expect(screen.getByRole('checkbox', { name: /The rarest of your year/ })).not.toBeDisabled()
})

test('the preview is the route\'s image for the picks, with a skeleton until it is in', async () => {
  open()
  const img = screen.getByAltText('Preview of the image of your year') as HTMLImageElement
  expect(img.getAttribute('src')).toContain('/api/wrap/2026/image?picks=achievements%2Cgame%2Cfinished%2Cstreak%2Cname')
  expect(img).toHaveClass('opacity-0')
  fireEvent.load(img)
  await waitFor(() => expect(img).toHaveClass('opacity-100'))
})

test('a preview that fails says so inside the dialog, with its retry', () => {
  open()
  fireEvent.error(screen.getByAltText('Preview of the image of your year'))
  expect(screen.getByRole('alert')).toHaveTextContent('Could not make the image. Try again.')
  expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
})

test('"Download image" saves the PNG for the current picks', async () => {
  fetchMock.mockResolvedValue({ ok: true, blob: async () => new Blob(['x'], { type: 'image/png' }) })
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  open()
  fireEvent.click(screen.getByRole('button', { name: 'Download image' }))
  await waitFor(() => expect(click).toHaveBeenCalledTimes(1))
  expect(fetchMock.mock.calls[0][0]).toContain('/api/wrap/2026/image?picks=')
})

test('a failed download is an inline alert, not a toast', async () => {
  fetchMock.mockResolvedValue({ ok: false, status: 500 })
  open()
  fireEvent.click(screen.getByRole('button', { name: 'Download image' }))
  expect(await screen.findByText('Could not download the image. Try again.')).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('Could not download the image. Try again.')
})

test('"Share…" is hidden when the browser cannot share a file', () => {
  open()
  expect(screen.queryByRole('button', { name: 'Share…' })).not.toBeInTheDocument()
})

test('"Share…" is there when it can', () => {
  setNavigator(() => true)
  open()
  expect(screen.getByRole('button', { name: 'Share…' })).toBeInTheDocument()
})
