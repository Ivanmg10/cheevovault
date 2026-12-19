import { render, screen, fireEvent, within, act } from '@testing-library/react'
import MainPagePinnedSectionShowcase from './MainPagePinnedSectionShowcase'
import { useOwnShowcase } from '@/context/ShowcaseContext'
import { useActivityHeatmapYear } from '@/context/ActivityHeatmapYearContext'
import { showcaseSlots } from '@/utils/showcase'
import { en } from '@/translations/en'

jest.mock('@/context/ShowcaseContext', () => ({ useOwnShowcase: jest.fn() }))
jest.mock('@/context/ActivityHeatmapYearContext', () => ({ useActivityHeatmapYear: jest.fn() }))
jest.mock('@/hooks/useProfileLibrary', () => ({ useProfileLibrary: () => ({ games: [], isLoading: false }) }))

const item = (k: string, id: number) => ({
  id, position: id - 1, source: 'ra' as const, gameId: 1, achievementKey: k, gameTitle: 'Zelda', title: `Logro ${k}`, description: null, badge: null, earnedAt: '2026-10-01T00:00:00.000Z',
})
const remove = jest.fn()
const add = jest.fn()
const addMany = jest.fn()
const setup = (items: ReturnType<typeof item>[], over: Record<string, unknown> = {}) =>
  (useOwnShowcase as jest.Mock).mockReturnValue({
    items, slots: showcaseSlots(items), isLoading: false, error: false, retry: jest.fn(), remove, add, addMany, arrange: jest.fn(), full: items.length >= 5, has: () => false, ...over,
  })

beforeEach(() => {
  jest.clearAllMocks()
  ;(useActivityHeatmapYear as jest.Mock).mockReturnValue({
    achievements: [{ Date: '2026-09-01 10:00:00', AchievementID: 42, Title: 'Sin daños', Description: '', BadgeName: '', GameID: 3, GameTitle: 'Super Metroid', HardcoreMode: '1', Points: 5, ConsoleName: 'SNES' }],
  })
})

test('five centred places with gaps and hover or focus reveals controls, with a touch edit toggle', () => {
  setup([item('1', 1), item('2', 2), item('3', 5)])
  render(<MainPagePinnedSectionShowcase />)
  expect(screen.getByRole('heading', { name: en.showcase.title })).toBeInTheDocument()
  expect(screen.getByRole('list').parentElement).toHaveClass('justify-center', 'flex-wrap')
  const cells = screen.getAllByRole('listitem')
  expect(cells).toHaveLength(5)
  for (const cell of cells) expect(cell).toHaveClass('w-[calc(50%-0.375rem)]', 'sm:w-40', 'h-44')
  expect(within(cells[4]).getByRole('article')).toHaveTextContent('Logro 3')
  expect(within(cells[2]).getByRole('button')).toHaveClass('border-dashed', 'h-full', 'w-full')
  expect(screen.getAllByRole('link', { name: /Zelda/ })).toHaveLength(3)
  expect(screen.getAllByRole('button', { name: en.showcase.addSlot })).toHaveLength(2)
  const grip = { name: en.cards.dragToReorder + ': Logro 1' }
  const handle = screen.getByRole('button', grip)
  const cross = screen.getByRole('button', { name: en.showcase.remove + ': Logro 1' })
  for (const control of [handle, cross]) {
    expect(control.parentElement).toHaveClass('opacity-0', 'group-hover:opacity-100', 'group-focus-within:opacity-100')
  }
  const edit = screen.getByRole('button', { name: en.showcase.edit, pressed: false })
  expect(edit).toHaveClass('pointer-fine:hidden')
  fireEvent.click(edit)
  expect(handle.parentElement).toHaveClass('opacity-100')
  expect(cross.parentElement).toHaveClass('opacity-100')
  expect(handle).toHaveAttribute('tabindex', '0')
  expect(screen.getAllByRole('button', { name: en.showcase.addSlot })).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: `${en.showcase.remove}: Logro 1` }))
  expect(remove).toHaveBeenCalledWith(item('1', 1))
  fireEvent.click(screen.getByRole('button', { name: en.cards.done, pressed: true }))
  expect(handle.parentElement).toHaveClass('opacity-0')
  expect(cross.parentElement).toHaveClass('opacity-0')
})

test('a free slot opens the picker', async () => {
  setup([])
  render(<MainPagePinnedSectionShowcase />)
  const slots = screen.getAllByRole('button', { name: en.showcase.addSlot })
  expect(slots).toHaveLength(5)
  fireEvent.click(slots[4])
  const dialog = await screen.findByRole('dialog', { name: en.showcase.pickerTitle })
  expect(within(dialog).getAllByRole('button', { name: en.showcase.addSlot })[4]).toHaveAttribute('aria-pressed', 'true')
  expect(within(dialog).getByText(en.showcase.pickerNone)).toBeInTheDocument()
})

test('full: no empty slot, but the picker still opens for replacement', async () => {
  setup(['1', '2', '3', '4', '5'].map((k, i) => item(k, i + 1)))
  render(<MainPagePinnedSectionShowcase />)
  expect(screen.queryByRole('button', { name: en.showcase.addSlot })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: en.showcase.pickerTitle }))
  expect(await screen.findByRole('dialog')).toBeInTheDocument()
  expect(screen.getByText(en.showcase.count.replace('{n}', '5'))).toBeInTheDocument()
})

test('the edit grip starts and cancels a keyboard drag', async () => {
  setup([item('1', 1), item('2', 2)])
  render(<MainPagePinnedSectionShowcase />)
  const grip = screen.getByRole('button', { name: en.cards.dragToReorder + ': Logro 1' })
  fireEvent.keyDown(grip, { code: 'Space' })
  expect(grip).toHaveAttribute('aria-pressed', 'true')
  expect(grip.parentElement).toHaveClass('opacity-100')
  // dnd-kit attaches its document listener on the next tick.
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)))
  fireEvent.keyDown(document, { code: 'Escape' })
  expect(grip).not.toHaveAttribute('aria-pressed')
})
