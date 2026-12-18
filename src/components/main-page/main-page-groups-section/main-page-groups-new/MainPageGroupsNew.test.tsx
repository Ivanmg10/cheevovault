jest.mock('@/utils/apiCallsUtils', () => ({ addGamesToGroup: jest.fn() }))
jest.mock('@/lib/notify', () => ({ notify: { success: jest.fn(), error: jest.fn() } }))
jest.mock('@/components/groups/GroupModal', () => ({
  __esModule: true,
  default: ({ isOpen, onSave }: { isOpen: boolean; onSave: (d: unknown) => Promise<void> }) =>
    isOpen ? (
      <button
        data-testid="modal-save"
        onClick={() => onSave({ title: 'New', description: '', icon: '', is_public: false, initialGames: (globalThis as { __games?: unknown[] }).__games }).catch(() => {})}
      >
        modal
      </button>
    ) : null,
}))

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import MainPageGroupsNew from './MainPageGroupsNew'
import { addGamesToGroup } from '@/utils/apiCallsUtils'
import { notify } from '@/lib/notify'
import { en } from '@/translations/en'

const createGroup = jest.fn()
const onCreated = jest.fn()
const props = { groups: [], createGroup, onCreated }

beforeEach(() => {
  jest.clearAllMocks()
  ;(globalThis as { __games?: unknown[] }).__games = undefined
  createGroup.mockResolvedValue({ id: 99 })
  ;(addGamesToGroup as jest.Mock).mockResolvedValue([])
})

describe('creating', () => {
  const open = async () => {
    expect(screen.queryByTestId('modal-save')).toBeNull()
    fireEvent.click(screen.getAllByRole('button', { name: en.groups.newGroup })[0])
    fireEvent.click(await screen.findByTestId('modal-save'))
  }

  test('creates the group, leaving empty fields out, and says so', async () => {
    render(<MainPageGroupsNew {...props} />)
    await open()
    await waitFor(() => expect(notify.success).toHaveBeenCalledWith(en.toast.groupCreated))
    expect(onCreated).toHaveBeenCalledWith(99)
    expect(createGroup).toHaveBeenCalledWith({ title: 'New', description: undefined, icon: undefined, is_public: false })
    expect(addGamesToGroup).not.toHaveBeenCalled()
  })

  test('the games picked are added to it', async () => {
    ;(globalThis as { __games?: unknown[] }).__games = [{ id: 1 }, { id: 2 }]
    render(<MainPageGroupsNew {...props} />)
    await open()
    await waitFor(() => expect(addGamesToGroup).toHaveBeenCalledWith(99, [{ id: 1 }, { id: 2 }]))
    expect(notify.success).toHaveBeenCalledWith(en.toast.groupCreated)
  })

  test('when some games could not be added, it says so instead of claiming success', async () => {
    ;(globalThis as { __games?: unknown[] }).__games = [{ id: 1 }]
    ;(addGamesToGroup as jest.Mock).mockResolvedValue([{ id: 1 }])
    render(<MainPageGroupsNew {...props} />)
    await open()
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith(en.toast.someGamesFailed))
    expect(onCreated).toHaveBeenCalledWith(99)
    expect(notify.success).not.toHaveBeenCalled()
  })
})
