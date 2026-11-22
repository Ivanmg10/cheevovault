import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import WrapNotReady from './WrapNotReady'

const mockBuild = jest.fn()
const mockState = { building: false, error: null as string | null }
jest.mock('@/hooks/useWrapBuild', () => ({ useWrapBuild: () => ({ build: mockBuild, ...mockState }) }))

beforeEach(() => {
  jest.clearAllMocks()
  mockState.building = false
  mockState.error = null
})

test('without the preview it only says it is not ready: no button', () => {
  render(<WrapNotReady year={2026} preview={false} onBuilt={jest.fn()} />)
  expect(screen.getByText('Your wrap is not ready yet')).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

test('with the preview it offers to build now, says what data it uses, and reads the wrap again when it is kept', async () => {
  mockBuild.mockResolvedValue(true)
  const onBuilt = jest.fn()
  render(<WrapNotReady year={2026} preview onBuilt={onBuilt} />)
  expect(screen.getByText('It uses your data up to today. The real one is made on 24 December.')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Prepare my wrap now' }))
  await waitFor(() => expect(onBuilt).toHaveBeenCalled())
  expect(mockBuild).toHaveBeenCalled()
})

test('a build that fails does not read again, and its error is put into words, never the code', async () => {
  mockBuild.mockResolvedValue(false)
  mockState.error = 'too-many'
  const onBuilt = jest.fn()
  render(<WrapNotReady year={2026} preview onBuilt={onBuilt} />)
  fireEvent.click(screen.getByRole('button', { name: 'Prepare my wrap now' }))
  await waitFor(() => expect(mockBuild).toHaveBeenCalled())
  expect(onBuilt).not.toHaveBeenCalled()
  expect(screen.getByRole('alert')).toHaveTextContent('You have asked for too many previews. Try again in an hour.')
  expect(screen.queryByText('too-many')).not.toBeInTheDocument()
})

test('while it builds the button is blocked', () => {
  mockState.building = true
  render(<WrapNotReady year={2026} preview onBuilt={jest.fn()} />)
  expect(screen.getByRole('button', { name: 'Prepare my wrap now' })).toBeDisabled()
})
