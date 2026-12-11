import { render, screen } from '@testing-library/react'
import MainPageProfileRaStats from './MainPageProfileRaStats'
import { useRaPlaytime } from '@/hooks/useRaPlaytime'
import { en } from '@/translations/en'
import { formatPlaytime } from '@/utils/steamFeed'
import type { RetroAchievementsUserProfile } from '@/types/types'

jest.mock('@/hooks/useRaPlaytime', () => ({ useRaPlaytime: jest.fn() }))

const user = { TotalPoints: 272, TotalSoftcorePoints: 2202, TotalTruePoints: 951 } as RetroAchievementsUserProfile
const hours = (minutes: number | null, isLoading = false) => (useRaPlaytime as jest.Mock).mockReturnValue({ minutes, isLoading })

test('the four points figures, and a total play time under them when RA hours are kept (#227)', () => {
  hours(990)
  render(<MainPageProfileRaStats user={user} />)
  expect(screen.getByText(en.profileStats.hardcorePoints)).toBeInTheDocument()
  expect(screen.getByText(en.steam.totalPlaytime).nextElementSibling).toHaveTextContent(formatPlaytime(990, en.steam, 'en'))
})

test('no play time figure when there are none kept, or on a card that does not read them', () => {
  hours(0)
  const { rerender } = render(<MainPageProfileRaStats user={user} />)
  expect(screen.queryByText(en.steam.totalPlaytime)).not.toBeInTheDocument()
  hours(null)
  rerender(<MainPageProfileRaStats user={user} />)
  expect(screen.queryByText(en.steam.totalPlaytime)).not.toBeInTheDocument()
})

test('while the hours are being read the figure holds its room, loading', () => {
  hours(null, true)
  render(<MainPageProfileRaStats user={user} />)
  expect(screen.getByText(en.steam.totalPlaytime)).toBeInTheDocument()
})
