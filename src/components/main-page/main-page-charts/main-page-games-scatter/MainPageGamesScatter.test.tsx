jest.mock('@/hooks/useGameHours', () => ({ useGameHours: jest.fn() }))
jest.mock('@/context/MainPlatformContext', () => ({ useMainPlatform: jest.fn() }))

import { fireEvent, render, screen } from '@testing-library/react'
import MainPageGamesScatter from './MainPageGamesScatter'
import { useGameHours } from '@/hooks/useGameHours'
import { useMainPlatform } from '@/context/MainPlatformContext'
import { en } from '@/translations/en'
import type { RecentAchievement } from '@/types/types'

const DAY = `${new Date(Date.now() - 5 * 86_400_000).toISOString().slice(0, 10)} 10:00:00`
const OLD = `${new Date(Date.now() - 45 * 86_400_000).toISOString().slice(0, 10)} 10:00:00`
const unlock = (GameID: number, GameTitle: string, Date = DAY, Source?: 'steam') =>
  ({ Date, GameID, GameTitle, ConsoleName: 'SNES', GameIcon: `/Images/${GameID}.png`, Source }) as RecentAchievement

const hours = (rows: unknown[], over: Record<string, unknown> = {}) =>
  (useGameHours as jest.Mock).mockReturnValue({ rows, isLoading: false, error: false, refetch: jest.fn(), ...over })

const zelda = { source: 'ra', id: 7, title: 'Zelda', icon: 'https://x/7.png', subtitle: 'SNES', href: '/gameInfo/7', minutes: 120 }
const metroid = { source: 'ra', id: 8, title: 'Metroid', icon: 'https://x/8.png', subtitle: 'SNES', href: '/gameInfo/8', minutes: 600 }

beforeEach(() => {
  jest.clearAllMocks()
  ;(useMainPlatform as jest.Mock).mockReturnValue({ linked: ['ra', 'steam', 'xbox'] })
})

test('joins the achievements of the last 30 days with the hours, one cover per game, linked to its page', () => {
  hours([zelda, metroid])
  render(<MainPageGamesScatter achievements={[unlock(7, 'Zelda'), unlock(7, 'Zelda'), unlock(7, 'Zelda', OLD), unlock(9, 'Mario'), unlock(1, 'Portal', DAY, 'steam')]} />)
  expect(screen.getByText(en.cards.gamesScatter)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Zelda: 2 achievements, 2 h' })).toHaveAttribute('href', '/gameInfo/7')
  expect(screen.getByRole('link', { name: `Metroid: 0 achievements, 10 h` })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: `Mario: 1 achievement, ${en.cards.scatterNoHours}` })).toHaveAttribute('href', '/gameInfo/9')
  expect(screen.getByRole('link', { name: `Portal: 1 achievement, ${en.cards.scatterNoHours}` })).toHaveAttribute('href', '/steamGame/1')
  // The old Zelda unlock is past the 30 days.
  expect(screen.getAllByRole('link')).toHaveLength(4)
})

test('its own switch narrows it to one platform, and Xbox, with no hours per day, is never on it', () => {
  hours([zelda])
  render(<MainPageGamesScatter achievements={[unlock(7, 'Zelda'), unlock(1, 'Portal', DAY, 'steam'), { ...unlock(5, 'Halo'), Source: 'xbox' } as RecentAchievement]} />)
  expect(screen.getAllByRole('link')).toHaveLength(2)
  expect(screen.queryByRole('button', { name: 'PSN' })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Steam' }))
  expect(screen.getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['/steamGame/1'])
  fireEvent.click(screen.getByRole('button', { name: en.cards.scatterAll }))
  expect(screen.getAllByRole('link')).toHaveLength(2)
})

test('says which game pays off the most, and the numbers of a game looked at', () => {
  hours([zelda, metroid])
  render(<MainPageGamesScatter achievements={[unlock(7, 'Zelda'), unlock(7, 'Zelda'), unlock(8, 'Metroid')]} />)
  expect(screen.getByText('Zelda pays off the most: 2 achievements in 2 h.')).toBeInTheDocument()
  fireEvent.focus(screen.getByRole('link', { name: /^Zelda/ }))
  expect(screen.getByRole('tooltip')).toHaveTextContent('Zelda')
  expect(screen.getByRole('tooltip')).toHaveTextContent('1.0 an hour')
})

test('few games with hours yet: the note says since when they are kept', () => {
  hours([zelda])
  render(<MainPageGamesScatter achievements={[]} />)
  expect(screen.getByText(/Hours per day are kept from Nov 21/)).toBeInTheDocument()
})

test('nothing in 30 days: an empty state', () => {
  hours([])
  render(<MainPageGamesScatter achievements={[unlock(7, 'Zelda', OLD)]} />)
  expect(screen.getByText(en.cards.noData)).toBeInTheDocument()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})

test('a skeleton while either is on its way, and a retry when the hours failed', () => {
  hours([], { isLoading: true })
  const { rerender } = render(<MainPageGamesScatter achievements={[]} />)
  expect(screen.queryByText(en.cards.noData)).not.toBeInTheDocument()
  const refetch = jest.fn()
  hours([], { error: true, refetch })
  rerender(<MainPageGamesScatter achievements={[]} />)
  fireEvent.click(screen.getByRole('button', { name: en.gameInfoPage.retry }))
  expect(refetch).toHaveBeenCalled()
})
