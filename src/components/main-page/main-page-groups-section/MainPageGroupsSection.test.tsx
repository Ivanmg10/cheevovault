import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import MainPageGroupsSection from './MainPageGroupsSection'
import { useGroups } from '@/hooks/useGroups'

jest.mock('@/hooks/useGroups', () => ({ useGroups: jest.fn() }))
jest.mock('@/components/groups/GroupModal', () => ({
  __esModule: true,
  default: ({ onSave }: { onSave: (data: { title: string }) => void }) => (
    <button onClick={() => onSave({ title: 'Pendientes' })}>Save group</button>
  ),
}))
jest.mock('@/components/main-page/main-page-group-feature/MainPageGroupFeature', () => ({
  __esModule: true,
  default: ({ group }: { group: { title: string } }) => <div data-testid="feature">{group.title}</div>,
}))


const details = { updated_at: '2026-01-01T00:00:00Z', game_count: 2, total_possible: 0 }
const groups = [
  { ...details, id: 1, title: 'Pokémon', total_awarded: 2, total_possible: 3 },
  { ...details, id: 2, title: 'Pendientes', total_possible: 0 },
]

test('opens on the first group, in the user’s order', () => {
  ;(useGroups as jest.Mock).mockReturnValue({ groups })
  render(<MainPageGroupsSection />)
  expect(screen.getByTestId('feature')).toHaveTextContent('Pokémon')
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('67%')
  expect(screen.queryByRole('tab')).toBeNull()
})

test('picking another group in the list shows it in full', () => {
  ;(useGroups as jest.Mock).mockReturnValue({ groups })
  render(<MainPageGroupsSection />)
  const first = screen.getByTestId('feature')
  fireEvent.click(screen.getByRole('button', { name: /Pendientes/ }))
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('Pendientes')
  expect(screen.getByTestId('feature')).toHaveTextContent('Pendientes')
  expect(first).not.toBeInTheDocument()
})

test('creating a group selects it and refreshes the group totals', async () => {
  const fetchGroups = jest.fn()
  const createGroup = jest.fn().mockResolvedValue(groups[1])
  const mockGroups = useGroups as jest.Mock
  mockGroups.mockReturnValue({ groups: [groups[0]], createGroup, fetchGroups })
  const { rerender } = render(<MainPageGroupsSection />)
  fireEvent.click(screen.getAllByRole('button', { name: 'New group' })[0])
  fireEvent.click(await screen.findByRole('button', { name: 'Save group' }))
  await waitFor(() => expect(fetchGroups).toHaveBeenCalledTimes(1))
  mockGroups.mockReturnValue({ groups, createGroup, fetchGroups })
  rerender(<MainPageGroupsSection />)
  expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('Pendientes')
})

test('no groups: offers to create the first one', () => {
  ;(useGroups as jest.Mock).mockReturnValue({ groups: [] })
  render(<MainPageGroupsSection />)
  expect(screen.queryByTestId('feature')).not.toBeInTheDocument()
  expect(screen.getByText('No groups yet')).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: 'New group' })[0]).toBeInTheDocument()
})

test('at the limit the new group action disappears', () => {
  const full = Array.from({ length: 10 }, (_, id) => ({ ...details, id, title: String(id), total_possible: 0 }))
  ;(useGroups as jest.Mock).mockReturnValue({ groups: full })
  render(<MainPageGroupsSection />)
  expect(screen.getAllByRole('button')).toHaveLength(10)
  expect(screen.queryByRole('button', { name: 'New group' })).toBeNull()
})

test('retries a failed read', () => {
  const fetchGroups = jest.fn()
  ;(useGroups as jest.Mock).mockReturnValue({ groups: [], error: true, fetchGroups })
  render(<MainPageGroupsSection />)
  expect(screen.getByRole('alert')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button'))
  expect(fetchGroups).toHaveBeenCalled()
})

test('holds two cards and eight covers while loading', () => {
  ;(useGroups as jest.Mock).mockReturnValue({ groups: [], isLoading: true })
  const { container } = render(<MainPageGroupsSection />)
  expect(container.querySelector('[aria-busy="true"]')?.children).toHaveLength(2)
  expect(container.querySelectorAll('[aria-busy="true"] .aspect-square')).toHaveLength(8)
  expect(screen.queryByRole('button')).toBeNull()
})
