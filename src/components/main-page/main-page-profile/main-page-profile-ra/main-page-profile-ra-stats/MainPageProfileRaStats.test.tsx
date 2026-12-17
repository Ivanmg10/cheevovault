import { render, screen } from '@testing-library/react'
import MainPageProfileRaStats from './MainPageProfileRaStats'
import { useRaPlaytime } from '@/hooks/useRaPlaytime'
import { useSubject } from '@/context/SubjectContext'
import { en } from '@/translations/en'
import { formatPlaytime } from '@/utils/steamFeed'
import type { RetroAchievementsUserProfile } from '@/types/types'

jest.mock('@/hooks/useRaPlaytime', () => ({ useRaPlaytime: jest.fn() }))
jest.mock('@/context/SubjectContext', () => ({ useSubject: jest.fn(() => null) }))

const user = { TotalPoints: 272, TotalSoftcorePoints: 2202, TotalTruePoints: 951 } as RetroAchievementsUserProfile
const hours = (minutes: number | null, isLoading = false) => (useRaPlaytime as jest.Mock).mockReturnValue({ minutes, isLoading })

test('my fourth figure is total playtime after the three points figures', () => {
  hours(990)
  const { container } = render(<MainPageProfileRaStats user={user} />)
  const figures = container.firstElementChild!.children
  expect(figures).toHaveLength(4)
  expect(figures[0]).toHaveTextContent(en.profileStats.hardcorePoints)
  expect(figures[1]).toHaveTextContent(en.profileStats.truePoints)
  expect(figures[2]).toHaveTextContent(en.profileStats.softcorePoints)
  expect(figures[3]).toHaveTextContent(en.steam.totalPlaytime)
  expect(figures[3]).not.toHaveClass('col-span-2')
  expect(screen.queryByText(en.profileStats.retroRatio)).not.toBeInTheDocument()
  expect(screen.getByText(en.steam.totalPlaytime).nextElementSibling).toHaveTextContent(formatPlaytime(990, en.steam, 'en'))
})

test.each([0, null])('my playtime shows zero for %s minutes', minutes => {
  hours(minutes)
  render(<MainPageProfileRaStats user={user} />)
  expect(screen.getByText(en.steam.totalPlaytime).nextElementSibling).toHaveTextContent('0 min')
})

test('while the hours are being read the figure holds its room, loading', () => {
  hours(null, true)
  render(<MainPageProfileRaStats user={user} />)
  expect(screen.getByText(en.steam.totalPlaytime).nextElementSibling?.querySelector('.bg-skeleton')).toBeInTheDocument()
})

test('another player’s card keeps RetroRatio and never shows my hours', () => {
  jest.mocked(useSubject).mockReturnValueOnce('someone')
  hours(990)
  render(<MainPageProfileRaStats user={user} />)
  expect(screen.getByText(en.profileStats.retroRatio).nextElementSibling).toHaveTextContent('3.50')
  expect(screen.queryByText(en.steam.totalPlaytime)).not.toBeInTheDocument()
})
