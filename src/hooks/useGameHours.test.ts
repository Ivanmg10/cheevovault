jest.mock('@/hooks/useRecentHours', () => ({ useRecentHours: jest.fn() }))
jest.mock('@/context/GamesDataContext', () => ({ useGamesData: jest.fn() }))
jest.mock('@/context/SteamGamesDataContext', () => ({ useSteamGamesData: jest.fn() }))
jest.mock('@/context/PsnGamesDataContext', () => ({ usePsnGamesData: jest.fn() }))

import { renderHook } from '@testing-library/react'
import { useGameHours } from './useGameHours'
import { useRecentHours } from '@/hooks/useRecentHours'
import { useGamesData } from '@/context/GamesDataContext'
import { useSteamGamesData } from '@/context/SteamGamesDataContext'
import { usePsnGamesData } from '@/context/PsnGamesDataContext'

const hours = (over: Record<string, unknown> = {}) =>
  (useRecentHours as jest.Mock).mockReturnValue({ hours: { ra: [], steam: [], psn: [] }, isLoading: false, error: false, refetch: jest.fn(), ...over })

beforeEach(() => {
  jest.clearAllMocks()
  hours()
  ;(useGamesData as jest.Mock).mockReturnValue({ all: [], isLoading: false })
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: [], libraryLoading: false })
  ;(usePsnGamesData as jest.Mock).mockReturnValue({ library: [], libraryLoading: false })
})

test('Steam: each game of the visible library with its time and its page; one not in it is skipped', () => {
  hours({ hours: { ra: [], psn: [], steam: [{ gameKey: '620', minutes: 600 }, { gameKey: '1', minutes: 30 }] } })
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: [{ id: 620, title: 'Portal 2', imageIcon: 'https://cdn/620.jpg', consoleName: 'Steam' }], libraryLoading: false })
  const { result } = renderHook(() => useGameHours())
  expect(result.current.rows).toEqual([{ source: 'steam', id: 620, title: 'Portal 2', icon: 'https://cdn/620.jpg', subtitle: 'Steam', href: '/steamGame/620', minutes: 600 }])
})

test('RetroAchievements: the game of its library, with its console and picture', () => {
  hours({ hours: { steam: [], psn: [], ra: [{ gameKey: '7', minutes: 45 }] } })
  ;(useGamesData as jest.Mock).mockReturnValue({ all: [{ GameID: 7, Title: 'Zelda', ImageIcon: '/Images/7.png', ConsoleName: 'SNES' }], isLoading: false })
  const { result } = renderHook(() => useGameHours())
  expect(result.current.rows[0]).toMatchObject({ title: 'Zelda', subtitle: 'SNES', href: '/gameInfo/7', icon: 'https://retroachievements.org/Images/7.png' })
})

test('PlayStation: the played title the server named, linked to the trophy set that holds it', () => {
  hours({ hours: { steam: [], ra: [], psn: [{ gameKey: 'CUSA1_00', minutes: 300, title: 'The Ezio Collection', iconUrl: 'https://psn/ezio.png' }, { gameKey: 'CUSA2_00', minutes: 120 }] } })
  ;(usePsnGamesData as jest.Mock).mockReturnValue({
    library: [
      { id: 11, title: 'AC II', imageIcon: 'https://psn/ac2.png', consoleName: 'PS4', playedAs: ['CUSA1_00'] },
      { id: 12, title: 'Bloodborne', imageIcon: 'https://psn/bb.png', consoleName: 'PS4', playedAs: ['CUSA2_00'] },
    ],
    libraryLoading: false,
  })
  const { result } = renderHook(() => useGameHours())
  expect(result.current.rows.map((r) => [r.title, r.icon, r.href])).toEqual([
    ['The Ezio Collection', 'https://psn/ezio.png', '/psnGame/NPWR00000_11'],
    ['Bloodborne', 'https://psn/bb.png', '/psnGame/NPWR00000_12'],
  ])
})

test('loading until the hours and every library are in', () => {
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: [], libraryLoading: true })
  expect(renderHook(() => useGameHours()).result.current.isLoading).toBe(true)
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: [], libraryLoading: false })
  expect(renderHook(() => useGameHours()).result.current.isLoading).toBe(false)
})

test('every platform with hours at once, RA first', () => {
  hours({ hours: { ra: [{ gameKey: '7', minutes: 45 }], steam: [{ gameKey: '620', minutes: 600 }], psn: [] } })
  ;(useGamesData as jest.Mock).mockReturnValue({ all: [{ GameID: 7, Title: 'Zelda', ImageIcon: '/Images/7.png', ConsoleName: 'SNES' }], isLoading: false })
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: [{ id: 620, title: 'Portal 2', imageIcon: 'x', consoleName: 'Steam' }], libraryLoading: false })
  expect(renderHook(() => useGameHours()).result.current.rows.map((r) => r.source)).toEqual(['ra', 'steam'])
})
