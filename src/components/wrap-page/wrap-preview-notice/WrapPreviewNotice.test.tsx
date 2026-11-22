import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import WrapPreviewNotice from './WrapPreviewNotice'

const mockBuild = jest.fn()
const mockState = { building: false, error: null as string | null }
jest.mock('@/hooks/useWrapBuild', () => ({ useWrapBuild: () => ({ build: mockBuild, ...mockState }) }))

beforeEach(() => {
  jest.clearAllMocks()
  mockState.building = false
  mockState.error = null
})

test('says it is a preview and, without a way to rebuild, offers none', () => {
  render(<WrapPreviewNotice year={2026} builtAt="2026-11-22T10:00:00.000Z" />)
  expect(screen.getByText(/Preview with your data up to/)).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

test('makes it again with today’s data and reads the wrap again when it is kept', async () => {
  mockBuild.mockResolvedValue(true)
  const onRebuilt = jest.fn()
  render(<WrapPreviewNotice year={2026} builtAt="2026-11-22T10:00:00.000Z" onRebuilt={onRebuilt} />)
  fireEvent.click(screen.getByRole('button', { name: 'Make it again with today’s data' }))
  await waitFor(() => expect(onRebuilt).toHaveBeenCalled())
})

test('a rebuild that fails reads nothing again and says why in words', async () => {
  mockBuild.mockResolvedValue(false)
  mockState.error = 'too-many'
  const onRebuilt = jest.fn()
  render(<WrapPreviewNotice year={2026} builtAt="2026-11-22T10:00:00.000Z" onRebuilt={onRebuilt} />)
  fireEvent.click(screen.getByRole('button', { name: 'Make it again with today’s data' }))
  await waitFor(() => expect(mockBuild).toHaveBeenCalled())
  expect(onRebuilt).not.toHaveBeenCalled()
  expect(screen.getByRole('alert')).toHaveTextContent(/too many/i)
})
