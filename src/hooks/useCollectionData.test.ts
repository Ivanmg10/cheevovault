import { renderHook } from '@testing-library/react'
import { useCollectionData, LATEST_SHOWN } from './useCollectionData'
import { useGamesData } from '@/context/GamesDataContext'
import { useSteamGamesData } from '@/context/SteamGamesDataContext'
import { usePsnGamesData } from '@/context/PsnGamesDataContext'
import { useXboxGamesData } from '@/context/XboxGamesDataContext'
import { useUserAwards } from '@/hooks/useUserAwards'
import { usePerfectGamesOrder } from '@/hooks/usePerfectGamesOrder'

jest.mock('@/context/GamesDataContext', () => ({ useGamesData: jest.fn() }))
jest.mock('@/context/SteamGamesDataContext', () => ({ useSteamGamesData: jest.fn() }))
jest.mock('@/context/PsnGamesDataContext', () => ({ usePsnGamesData: jest.fn() }))
jest.mock('@/context/XboxGamesDataContext', () => ({ useXboxGamesData: jest.fn() }))
jest.mock('@/hooks/useUserAwards', () => ({ useUserAwards: jest.fn() }))
jest.mock('@/hooks/usePerfectGamesOrder', () => ({ usePerfectGamesOrder: jest.fn() }))

const ra = (id: number, title: string, pct = '1.0') => ({ GameID: id, Title: title, ImageIcon: `/Images/${id}.png`, ConsoleID: 1, ConsoleName: 'SNES', MaxPossible: 10, NumAwarded: 10, PctWon: pct, HardcoreMode: '1' })
const award = (id: number, at: string) => ({ AwardType: 'Mastery/Completion', AwardData: id, AwardedAt: at, AwardDataExtra: 1, Title: `Game ${id}`, ConsoleName: 'SNES', ImageIcon: `/Images/${id}.png` })
const library = (over: object = {}) => ({ library: [], libraryLoading: false, libraryError: null, refetch: jest.fn(), ...over })

function mocks(over: { ra?: object; steam?: object; psn?: object; xbox?: object; awards?: object } = {}) {
  ;(useGamesData as jest.Mock).mockReturnValue({ all: [ra(1, 'Zelda'), ra(2, 'Metroid'), ra(3, 'Kirby', '0.5')], isLoading: false, error: false, refetch: jest.fn(), ...over.ra })
  ;(useSteamGamesData as jest.Mock).mockReturnValue(library(over.steam))
  ;(usePsnGamesData as jest.Mock).mockReturnValue(library(over.psn))
  ;(useXboxGamesData as jest.Mock).mockReturnValue(library(over.xbox))
  ;(useUserAwards as jest.Mock).mockReturnValue({ awards: { VisibleUserAwards: [award(2, '2026-03-14 10:00:00'), award(1, '2026-03-09 10:00:00')] }, isLoading: false, error: false, refetch: jest.fn(), ...over.awards })
  ;(usePerfectGamesOrder as jest.Mock).mockReturnValue({ order: ['ra:2'], saveOrder: jest.fn(), error: false, retry: jest.fn() })
}

test('the games at 100% by the home rule, in the player order, with their days and the latest first', () => {
  mocks()
  const { result } = renderHook(() => useCollectionData())
  expect(result.current.games.map((g) => g.key)).toEqual(['ra:1', 'ra:2'])
  expect(result.current.ordered.map((g) => g.key)).toEqual(['ra:2', 'ra:1'])
  expect(result.current.counts).toMatchObject({ hc: 2, sc: 0 })
  expect(result.current.dated.map((d) => [d.game.key, d.day])).toEqual([['ra:1', '2026-03-09'], ['ra:2', '2026-03-14']])
  expect(result.current.latest.map((l) => l.id)).toEqual([2, 1])
  expect(LATEST_SHOWN).toBe(5)
})

test('the platform limits every summary before the latest cutoff but keeps the full collection for ordering', () => {
  const library = Array.from({ length: LATEST_SHOWN }, (_, id) => ({
    id, title: 'Portal', achievementsLoaded: true, maxPossible: 10, numAwarded: 10, pctWon: 100, hasStats: true, lastUnlock: '2026-04-01T10:00:00Z',
  }))
  mocks({ steam: { library }, xbox: { libraryError: 'offline' } })
  const { result } = renderHook(() => useCollectionData('ra'))
  expect(result.current.allGames).toHaveLength(2 + LATEST_SHOWN)
  expect(result.current.ordered.map((g) => g.key)).toEqual(['ra:2', 'ra:1'])
  expect(result.current.dated).toHaveLength(2)
  expect(result.current.latest.map((g) => g.key)).toEqual(['ra:2', 'ra:1'])
  expect(result.current.counts).toMatchObject({ hc: 2, steam: 0 })
  expect(result.current.games).toHaveLength(2)
  expect(renderHook(() => useCollectionData('psn')).result.current).toMatchObject({ games: [], latest: [], error: false, failedSources: ['xbox'] })
})

test('it is loading while any linked platform, the awards or the library is', () => {
  for (const over of [{ ra: { isLoading: true } }, { awards: { isLoading: true } }, { steam: { libraryLoading: true } }, { psn: { libraryLoading: true } }, { xbox: { libraryLoading: true } }]) {
    mocks(over)
    expect(renderHook(() => useCollectionData()).result.current.isLoading).toBe(true)
  }
  mocks()
  expect(renderHook(() => useCollectionData()).result.current.isLoading).toBe(false)
})

test('a platform that fails leaves only itself out: the rest shows, it is named, and retrying asks again only it', () => {
  const steamRefetch = jest.fn()
  const raRefetch = jest.fn()
  const psnRefetch = jest.fn()
  mocks({ steam: { libraryError: 'boom', refetch: steamRefetch }, ra: { refetch: raRefetch }, psn: { refetch: psnRefetch } })
  const { result } = renderHook(() => useCollectionData())
  expect(result.current.error).toBe(false)
  expect(result.current.failedSources).toEqual(['steam'])
  expect(result.current.games.length).toBeGreaterThan(0)
  result.current.retry()
  expect(steamRefetch).toHaveBeenCalled()
  expect(raRefetch).not.toHaveBeenCalled()
  expect(psnRefetch).not.toHaveBeenCalled()
})

test('with no platform linked it is empty, not loading and not an error', () => {
  mocks({ ra: { all: [] }, awards: { awards: null } })
  const { result } = renderHook(() => useCollectionData())
  expect(result.current).toMatchObject({ games: [], dated: [], latest: [], isLoading: false, error: false })
})

test('only when nothing could be read is the whole collection an error', () => {
  mocks({ ra: { all: [], error: true }, steam: { libraryError: 'boom' } })
  const { result } = renderHook(() => useCollectionData())
  expect(result.current.failedSources).toEqual(['ra', 'steam'])
  expect(result.current.error).toBe(true)
})
