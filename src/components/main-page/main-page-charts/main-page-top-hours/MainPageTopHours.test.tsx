jest.mock('@/hooks/useRecentHours', () => ({ useRecentHours: jest.fn() }))
jest.mock('@/context/GamesDataContext', () => ({ useGamesData: jest.fn() }))
jest.mock('@/context/SteamGamesDataContext', () => ({ useSteamGamesData: jest.fn() }))
jest.mock('@/context/PsnGamesDataContext', () => ({ usePsnGamesData: jest.fn() }))

import { render, screen, fireEvent } from '@testing-library/react'
import MainPageTopHours from './MainPageTopHours'
import { useRecentHours } from '@/hooks/useRecentHours'
import { useGamesData } from '@/context/GamesDataContext'
import { useSteamGamesData } from '@/context/SteamGamesDataContext'
import { usePsnGamesData } from '@/context/PsnGamesDataContext'
import { en } from '@/translations/en'

const hours = (over: Record<string, unknown> = {}) =>
  (useRecentHours as jest.Mock).mockReturnValue({ hours: { ra: [], steam: [], psn: [] }, isLoading: false, error: false, refetch: jest.fn(), ...over })

const steamGame = (id: number, title: string) => ({ id, title, imageIcon: `https://cdn/${id}.jpg`, consoleName: 'Steam' })

beforeEach(() => {
  jest.clearAllMocks()
  hours()
  ;(useGamesData as jest.Mock).mockReturnValue({ all: [], isLoading: false })
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: [], libraryLoading: false })
  ;(usePsnGamesData as jest.Mock).mockReturnValue({ library: [], libraryLoading: false })
})

const link = (name: RegExp) => screen.getByRole('link', { name })

test('Steam: each game of the visible library with its time, its page and a bar against the busiest', () => {
  hours({ hours: { ra: [], psn: [], steam: [{ gameKey: '620', minutes: 600 }, { gameKey: '730', minutes: 90 }, { gameKey: '1', minutes: 30 }] } })
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: [steamGame(620, 'Portal 2'), steamGame(730, 'CS')], libraryLoading: false })
  render(<MainPageTopHours platform="steam" />)
  expect(screen.getByText(en.cards.mostHours)).toBeInTheDocument()
  expect(link(/Portal 2/)).toHaveTextContent('10 h')
  expect(link(/Portal 2/).getAttribute('href')).toBe('/steamGame/620')
  expect(link(/Portal 2/).querySelector('img')?.getAttribute('src')).toBe('https://cdn/620.jpg')
  expect(link(/CS/)).toHaveTextContent('1.5 h')
  // Game 1 is not in the visible library (hidden, say): it is skipped.
  expect(screen.getAllByRole('link')).toHaveLength(2)
  const bars = [...document.querySelectorAll<HTMLElement>('[style*="width"]')].map((b) => b.style.width)
  expect(bars).toEqual(['100%', '15%'])
})

test('RetroAchievements: the game of its library, with its console and picture', () => {
  hours({ hours: { steam: [], psn: [], ra: [{ gameKey: '7', minutes: 45 }, { gameKey: '8', minutes: 20 }] } })
  ;(useGamesData as jest.Mock).mockReturnValue({ all: [{ GameID: 7, Title: 'Zelda', ImageIcon: '/Images/7.png', ConsoleName: 'SNES' }], isLoading: false })
  render(<MainPageTopHours platform="ra" />)
  expect(link(/Zelda/)).toHaveTextContent('SNES')
  expect(link(/Zelda/)).toHaveTextContent('45 min')
  expect(link(/Zelda/).getAttribute('href')).toBe('/gameInfo/7')
  expect(link(/Zelda/).querySelector('img')?.getAttribute('src')).toBe('https://retroachievements.org/Images/7.png')
  expect(screen.getAllByRole('link')).toHaveLength(1)
})

test('PlayStation: the played title the server named, linked to the trophy set that holds it', () => {
  hours({ hours: { steam: [], ra: [], psn: [
    { gameKey: 'CUSA1_00', minutes: 300, title: 'The Ezio Collection', iconUrl: 'https://psn/ezio.png' },
    { gameKey: 'CUSA2_00', minutes: 120 },
  ] } })
  ;(usePsnGamesData as jest.Mock).mockReturnValue({
    library: [
      { id: 11, titleId: 'NPWR11_00', title: 'AC II', imageIcon: 'https://psn/ac2.png', consoleName: 'PS4', playedAs: ['CUSA1_00'] },
      { id: 12, titleId: 'NPWR12_00', title: 'Bloodborne', imageIcon: 'https://psn/bb.png', consoleName: 'PS4', playedAs: ['CUSA2_00'] },
    ],
    libraryLoading: false,
  })
  render(<MainPageTopHours platform="psn" />)
  expect(link(/The Ezio Collection/).querySelector('img')?.getAttribute('src')).toBe('https://psn/ezio.png')
  expect(link(/The Ezio Collection/).getAttribute('href')).toBe('/psnGame/NPWR00000_11')
  // A played title the server has no name for takes the set's own.
  expect(link(/Bloodborne/).querySelector('img')?.getAttribute('src')).toBe('https://psn/bb.png')
})

test('shows at most six rows, and the note about hours kept from a date only under five', () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ gameKey: String(i + 1), minutes: 100 - i }))
  hours({ hours: { ra: [], psn: [], steam: many } })
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: many.map((m) => steamGame(Number(m.gameKey), `G${m.gameKey}`)), libraryLoading: false })
  const { rerender } = render(<MainPageTopHours platform="steam" />)
  expect(screen.getAllByRole('link')).toHaveLength(6)
  expect(screen.queryByText(/Hours per day are kept from/)).not.toBeInTheDocument()

  hours({ hours: { ra: [], psn: [], steam: many.slice(0, 2) } })
  rerender(<MainPageTopHours platform="steam" />)
  expect(screen.getByText(/Hours per day are kept from Nov 21/)).toBeInTheDocument()
})

test('no hours yet: an empty state with the date they are kept from, in RA\'s own words for RA', () => {
  const { rerender } = render(<MainPageTopHours platform="steam" />)
  expect(screen.getByText(en.cards.noHoursTitle)).toBeInTheDocument()
  expect(screen.getByText(/Hours per day are kept from Nov 21: they fill in as you play/)).toBeInTheDocument()
  rerender(<MainPageTopHours platform="ra" />)
  expect(screen.getByText(/From RetroAchievements, those of the games whose page you open/)).toBeInTheDocument()
})

test('Xbox keeps no hours per day: it says so and asks for nothing', () => {
  render(<MainPageTopHours platform="xbox" />)
  expect(screen.getByText(en.cards.noHoursXboxTitle)).toBeInTheDocument()
  expect(screen.getByText(en.cards.noHoursXboxSub)).toBeInTheDocument()
  expect(useRecentHours).toHaveBeenCalledWith(false)
})

test('a skeleton while the hours or the library are on their way, never the empty state', () => {
  hours({ hours: null, isLoading: true })
  const { rerender } = render(<MainPageTopHours platform="steam" />)
  expect(screen.queryByText(en.cards.mostHours)).not.toBeInTheDocument()
  expect(screen.queryByText(en.cards.noHoursTitle)).not.toBeInTheDocument()
  hours()
  ;(useSteamGamesData as jest.Mock).mockReturnValue({ library: [], libraryLoading: true })
  rerender(<MainPageTopHours platform="steam" />)
  expect(screen.queryByText(en.cards.noHoursTitle)).not.toBeInTheDocument()
})

test('a failed read offers to try again', () => {
  const refetch = jest.fn()
  hours({ hours: null, error: true, refetch })
  render(<MainPageTopHours platform="steam" />)
  fireEvent.click(screen.getByRole('button', { name: en.gameInfoPage.retry }))
  expect(refetch).toHaveBeenCalled()
})
