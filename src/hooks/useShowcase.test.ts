import { createElement, type ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useShowcase } from './useShowcase'
import { fetchWithRetry } from '@/lib/fetchWithRetry'
import { notify } from '@/lib/notify'
import { SubjectContext } from '@/context/SubjectContext'
import { en } from '@/translations/en'
import type { ShowcaseEntry, ShowcaseItem } from '@/utils/showcase'

jest.mock('@/lib/fetchWithRetry', () => ({ fetchWithRetry: jest.fn(), scheduleRetry: jest.fn(() => false) }))
jest.mock('@/lib/notify', () => ({ notify: { success: jest.fn(), error: jest.fn() } }))
const mockHidden = new Set<number>()
jest.mock('@/context/HiddenGamesContext', () => ({ useHiddenGames: () => ({ isHidden: (id: number) => mockHidden.has(id), isLoading: false }) }))

const entry = (k: string): ShowcaseEntry => ({
  source: 'ra', gameId: 1, achievementKey: k, gameTitle: 'Zelda', title: `A${k}`, description: null, badge: null, earnedAt: '2026-10-01T00:00:00.000Z',
})
const item = (k: string, id: number, position = id - 1): ShowcaseItem => ({ ...entry(k), id, position })
const respond = (status: number, body: unknown = {}) =>
  (global.fetch = jest.fn().mockResolvedValue({ ok: status < 400, status, json: async () => body }) as unknown as typeof fetch)

beforeEach(() => {
  jest.clearAllMocks()
  mockHidden.clear()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('loads the user’s own, or a profile’s by name', async () => {
  ;(fetchWithRetry as jest.Mock).mockResolvedValue([item('1', 1)])
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.isLoading).toBe(false))
  expect(result.current.items).toHaveLength(1)
  expect(fetchWithRetry).toHaveBeenCalledWith('/api/showcase')

  const wrapper = ({ children }: { children: ReactNode }) => createElement(SubjectContext.Provider, { value: 'luna' }, children)
  renderHook(() => useShowcase(), { wrapper })
  await waitFor(() => expect(fetchWithRetry).toHaveBeenCalledWith('/api/showcase?user=luna'))
})

test('adds at once, keeps the saved row, and says so', async () => {
  ;(fetchWithRetry as jest.Mock).mockResolvedValue([])
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.isLoading).toBe(false))
  respond(200, item('2', 9, 0))
  await act(() => result.current.add(entry('2')))
  expect(result.current.items).toEqual([item('2', 9, 0)])
  expect(result.current.has(entry('2'))).toBe(true)
  expect(notify.success).toHaveBeenCalledWith(en.toast.showcaseUpdated)
})

test('removing leaves a gap and an automatic add fills it before later items', async () => {
  const first = item('1', 1)
  const last = item('5', 5)
  ;(fetchWithRetry as jest.Mock).mockResolvedValue([first, last])
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.items).toHaveLength(2))
  respond(200)
  await act(() => result.current.remove(first))
  expect(result.current.slots).toEqual([null, null, null, null, last])
  respond(200, item('2', 6, 0))
  let saving!: Promise<void>
  act(() => { saving = result.current.add(entry('2')) })
  expect(result.current.items.map((row) => row.position)).toEqual([0, 4])
  expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)).toEqual(entry('2'))
  await act(() => saving)
  expect(result.current.slots).toEqual([item('2', 6, 0), null, null, null, last])
})

test('full: says so without asking; refused by the server as full: takes it back and says so', async () => {
  ;(fetchWithRetry as jest.Mock).mockResolvedValue(['1', '2', '3', '4', '5'].map((k, i) => item(k, i + 1)))
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.full).toBe(true))
  global.fetch = jest.fn() as unknown as typeof fetch
  await act(() => result.current.add(entry('6')))
  expect(global.fetch).not.toHaveBeenCalled()
  expect(notify.error).toHaveBeenCalledWith(en.toast.showcaseFull)

  ;(fetchWithRetry as jest.Mock).mockResolvedValue([])
  const other = renderHook(() => useShowcase())
  await waitFor(() => expect(other.result.current.isLoading).toBe(false))
  respond(409, { error: 'showcase-full' })
  await act(() => other.result.current.add(entry('7')))
  expect(other.result.current.items).toEqual([])
})

test('a failed remove or reorder goes back, saying so', async () => {
  ;(fetchWithRetry as jest.Mock).mockResolvedValue([item('1', 1), item('2', 2)])
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.items).toHaveLength(2))
  respond(500)
  await act(() => result.current.remove(item('1', 1)))
  expect(result.current.items).toHaveLength(2)
  expect(notify.error).toHaveBeenCalledWith(en.toast.showcaseFailed)

  await act(() => result.current.arrange([item('2', 2), null, null, item('1', 1), null]))
  expect(result.current.items.map((i) => i.id)).toEqual([1, 2])
  expect(notify.error).toHaveBeenCalledWith(en.toast.orderFailed)

  respond(200)
  await act(() => result.current.arrange([item('2', 2), null, null, item('1', 1), null]))
  expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)).toEqual({ slots: [2, null, null, 1, null] })
})

test('adds several at once, only as many as fit, with one message', async () => {
  ;(fetchWithRetry as jest.Mock).mockResolvedValue(['1', '2', '3'].map((k, i) => item(k, i + 1)))
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.items).toHaveLength(3))
  let id = 10
  global.fetch = jest.fn().mockImplementation(async () => ({ ok: true, status: 200, json: async () => item(String(id), id++) })) as unknown as typeof fetch
  await act(() => result.current.addMany([entry('4'), entry('5'), entry('6')]))
  expect(global.fetch).toHaveBeenCalledTimes(2)
  expect(result.current.items).toHaveLength(5)
  expect(notify.success).toHaveBeenCalledTimes(1)
})

test('fills a gap and replaces a taken place without reordering', async () => {
  const first = item('1', 1)
  ;(fetchWithRetry as jest.Mock).mockResolvedValue([first, item('2', 2)])
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.items).toHaveLength(2))
  const request = jest.fn()
    .mockResolvedValueOnce({ ok: true })
    .mockResolvedValueOnce({ ok: true, json: async () => item('4', 9, 1) })
    .mockResolvedValueOnce({ ok: true, json: async () => item('5', 10, 4) })
  global.fetch = request
  let saving!: Promise<void>
  act(() => { saving = result.current.fill([{ slot: 1, entry: entry('4') }, { slot: 4, entry: entry('5') }]) })
  expect(result.current.slots.map((i) => i && i.id)).toEqual([1, -1, null, null, -2])
  await act(() => saving)
  expect(result.current.slots).toEqual([first, item('4', 9, 1), null, null, item('5', 10, 4)])
  expect(request.mock.calls.map(([, options]) => options.method)).toEqual(['DELETE', 'POST', 'POST'])
  expect(request.mock.calls[0][0]).toBe('/api/showcase?id=2')
  expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({ ...entry('4'), position: 1 })
  expect(JSON.parse(request.mock.calls[2][1].body)).toEqual({ ...entry('5'), position: 4 })
  expect(notify.success).toHaveBeenCalledWith(en.toast.showcaseUpdated)
})

test.each([500, 409])('reads back the server after a replacement POST fails with %i', async (status) => {
  const old = item('1', 1)
  ;(fetchWithRetry as jest.Mock).mockResolvedValueOnce([old]).mockResolvedValue([])
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.items).toEqual([old]))
  global.fetch = jest.fn().mockResolvedValueOnce({ ok: true }).mockResolvedValue({ ok: false, status })
  await act(() => result.current.fill([{ slot: 0, entry: entry('2') }]))
  await waitFor(() => expect(result.current.items).toEqual([]))
  expect(fetchWithRetry).toHaveBeenCalledTimes(2)
  expect(notify.error).toHaveBeenCalledWith(status === 409 ? en.toast.showcaseFull : en.toast.showcaseFailed)
  expect(notify.success).not.toHaveBeenCalled()
})

test('a hidden game keeps its place: drawn empty, moved aside when dragged onto, replaced when filled', async () => {
  const shown = item('1', 1, 0)
  const hidden = { ...item('2', 2, 2), gameId: 7 }
  mockHidden.add(7)
  ;(fetchWithRetry as jest.Mock).mockResolvedValue([shown, hidden])
  const { result } = renderHook(() => useShowcase())
  await waitFor(() => expect(result.current.items).toEqual([shown]))
  expect(result.current.slots).toEqual([shown, null, null, null, null])

  respond(200)
  await act(() => result.current.arrange([null, null, shown, null, null]))
  expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)).toEqual({ slots: [2, null, 1, null, null] })

  respond(200, { ...item('3', 9, 0) })
  await act(() => result.current.fill([{ slot: 0, entry: entry('3') }]))
  expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe('/api/showcase?id=2')
})
