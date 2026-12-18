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


const groups = [
  { id: 1, title: 'Pokémon', total_awarded: 2, total_possible: 3 },
  { id: 2, title: 'Pendientes', total_possible: 0 },
]

test('opens on the first group, in the user’s order', () => {
  ;(useGroups as jest.Mock).mockReturnValue({ groups })
  render(<MainPageGroupsSection />)
  expect(screen.getByTestId('feature')).toHaveTextContent('Pokémon')
  expect(screen.getAllByRole('tab')).toHaveLength(2)
  expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('67%')
  expect(screen.getByRole('link', { name: 'See all groups' })).toHaveAttribute('href', '/groups')
})

test('picking another group in the list shows it in full', () => {
  ;(useGroups as jest.Mock).mockReturnValue({ groups })
  render(<MainPageGroupsSection />)
  const first = screen.getByTestId('feature')
  fireEvent.click(screen.getByRole('tab', { name: 'Pendientes' }))
  const tab = screen.getByRole('tab', { selected: true })
  const panel = screen.getByRole('tabpanel')
  expect(tab).toHaveAttribute('aria-controls', panel.id)
  expect(panel).toHaveAttribute('aria-labelledby', tab.id)
  expect(panel).toContainElement(screen.getByTestId('feature'))
  expect(screen.getByTestId('feature')).toHaveTextContent('Pendientes')
  expect(first).not.toBeInTheDocument()
})

test('creating a group selects it and refreshes the group totals', async () => {
  const fetchGroups = jest.fn()
  const createGroup = jest.fn().mockResolvedValue(groups[1])
  const mockGroups = useGroups as jest.Mock
  mockGroups.mockReturnValue({ groups: [groups[0]], createGroup, fetchGroups })
  const { rerender } = render(<MainPageGroupsSection />)
  fireEvent.click(screen.getByRole('button', { name: 'New group' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Save group' }))
  await waitFor(() => expect(fetchGroups).toHaveBeenCalledTimes(1))
  mockGroups.mockReturnValue({ groups, createGroup, fetchGroups })
  rerender(<MainPageGroupsSection />)
  expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Pendientes')
})

test('no groups: offers to create the first one', () => {
  ;(useGroups as jest.Mock).mockReturnValue({ groups: [] })
  render(<MainPageGroupsSection />)
  expect(screen.queryByTestId('feature')).not.toBeInTheDocument()
  expect(screen.getByText('No groups yet')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'New group' })).toBeInTheDocument()
})

test('at the limit the new group action disappears', () => {
  const full = Array.from({ length: 10 }, (_, id) => ({ id, title: String(id), total_possible: 0 }))
  ;(useGroups as jest.Mock).mockReturnValue({ groups: full })
  render(<MainPageGroupsSection />)
  expect(screen.getAllByRole('tab')).toHaveLength(10)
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

test('holds the tabs and eight covers while loading', () => {
  ;(useGroups as jest.Mock).mockReturnValue({ groups: [], isLoading: true })
  const { container } = render(<MainPageGroupsSection />)
  expect(container.querySelectorAll('[aria-busy="true"] .aspect-square')).toHaveLength(8)
  expect(screen.queryByRole('button')).toBeNull()
})
