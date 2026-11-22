import type { ReactNode } from 'react'
import { render, renderHook, screen, waitFor } from '@testing-library/react'
import { useSession } from 'next-auth/react'
import { RaPlaytimeProvider, useRaGameMinutes, useRaPlaytime } from './RaPlaytimeContext'
import { useHiddenGames } from '@/context/HiddenGamesContext'
import { useSubject } from '@/context/SubjectContext'

jest.mock('@/context/HiddenGamesContext', () => ({ useHiddenGames: jest.fn() }))
jest.mock('@/context/SubjectContext', () => ({ useSubject: jest.fn() }))

const wrapper = ({ children }: { children: ReactNode }) => <RaPlaytimeProvider>{children}</RaPlaytimeProvider>

const signedIn = (user: Record<string, unknown>) => (useSession as jest.Mock).mockReturnValue({ data: { user }, status: 'authenticated', update: jest.fn() })

beforeEach(() => {
  jest.clearAllMocks()
  ;(useHiddenGames as jest.Mock).mockReturnValue({ isHidden: () => false })
  ;(useSubject as jest.Mock).mockReturnValue(null)
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ total: 150, games: { '5': 120, '9': 30 } }) })
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('asks for nothing without a linked RA account', () => {
  signedIn({ id: '7' })
  const { result } = renderHook(() => useRaPlaytime(), { wrapper })
  expect(global.fetch).not.toHaveBeenCalled()
  expect(result.current).toMatchObject({ minutes: null, isLoading: false })
})

test('loads the known hours once, loading until the answer is in', async () => {
  signedIn({ id: 'u1', raLinked: true })
  const { result } = renderHook(() => useRaPlaytime(), { wrapper })
  expect(result.current).toMatchObject({ minutes: null, isLoading: true })
  await waitFor(() => expect(result.current.minutes).toBe(150))
  expect(result.current.isLoading).toBe(false)
  expect(global.fetch).toHaveBeenCalledTimes(1)
  expect(global.fetch).toHaveBeenCalledWith('/api/ra/playtime', expect.anything())
})

test('leaves out the hours of hidden games', async () => {
  signedIn({ id: 'u2', raLinked: true })
  ;(useHiddenGames as jest.Mock).mockReturnValue({ isHidden: (id: number) => id === 5 })
  const { result } = renderHook(() => useRaPlaytime(), { wrapper })
  await waitFor(() => expect(result.current.minutes).toBe(30))
})

test("never reads on someone else's profile: the hours are the viewer's own", () => {
  signedIn({ id: 'u3', raLinked: true })
  ;(useSubject as jest.Mock).mockReturnValue('other')
  const { result } = renderHook(() => useRaPlaytime(), { wrapper })
  expect(global.fetch).not.toHaveBeenCalled()
  expect(result.current).toMatchObject({ minutes: null, isLoading: false })
})

test('a failed read ends loading with an error and no hours', async () => {
  signedIn({ id: 'u4', raLinked: true })
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({}) })
  const { result } = renderHook(() => useRaPlaytime(), { wrapper })
  await waitFor(() => expect(result.current.error).toBe(true))
  expect(result.current).toMatchObject({ minutes: null, isLoading: false })
})

function Reader({ id }: { id: number }) {
  const minutes = useRaGameMinutes(id)
  return <p>{`${id}:${minutes}`}</p>
}

test('every reader shares one read, and a game with no hours or none known is null', async () => {
  signedIn({ id: 'u5', raLinked: true })
  render(
    <RaPlaytimeProvider>
      <Reader id={5} />
      <Reader id={9} />
      <Reader id={77} />
    </RaPlaytimeProvider>,
  )
  await waitFor(() => expect(screen.getByText('5:120')).toBeInTheDocument())
  expect(screen.getByText('9:30')).toBeInTheDocument()
  expect(screen.getByText('77:null')).toBeInTheDocument()
  expect(global.fetch).toHaveBeenCalledTimes(1)
})

test('a game kept with 0 minutes is null, like a missing one', async () => {
  signedIn({ id: 'u6', raLinked: true })
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ total: 0, games: { '5': 0 } }) })
  render(<RaPlaytimeProvider><Reader id={5} /></RaPlaytimeProvider>)
  await waitFor(() => expect(global.fetch).toHaveBeenCalled())
  await waitFor(() => expect(screen.getByText('5:null')).toBeInTheDocument())
})

test("a reader on someone else's profile gets nothing, even with the provider above reading the viewer's own", async () => {
  signedIn({ id: 'u7', raLinked: true })
  ;(useSubject as jest.Mock).mockReturnValue('other')
  render(<RaPlaytimeProvider><Reader id={5} /></RaPlaytimeProvider>)
  expect(screen.getByText('5:null')).toBeInTheDocument()
  expect(global.fetch).not.toHaveBeenCalled()
})

test('with no provider a reader answers nothing and asks for nothing', () => {
  signedIn({ id: 'u8', raLinked: true })
  render(<Reader id={5} />)
  expect(screen.getByText('5:null')).toBeInTheDocument()
  expect(global.fetch).not.toHaveBeenCalled()
})
