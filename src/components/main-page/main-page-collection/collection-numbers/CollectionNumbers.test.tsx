import { fireEvent, render, screen } from '@testing-library/react'
import CollectionNumbers from './CollectionNumbers'
import { en } from '@/translations/en'
import type { UserAwards } from '@/types/types'
import type { SteamGameProgress } from '@/types/steam'
import { psnGameFixture } from '@/test-utils/psnFixtures'
import { xboxGameFixture } from '@/test-utils/xboxFixtures'
import { formatPlaytime } from '@/utils/steamFeed'
import { useRaPlaytime } from '@/hooks/useRaPlaytime'

jest.mock('@/hooks/useRaPlaytime', () => ({ useRaPlaytime: jest.fn() }))

beforeEach(() => {
  ;(useRaPlaytime as jest.Mock).mockReturnValue({ minutes: null, isLoading: false })
})

const awards = {
  TotalAwardsCount: 27, MasteryAwardsCount: 7, CompletionAwardsCount: 2, BeatenHardcoreAwardsCount: 15,
  BeatenSoftcoreAwardsCount: 3, EventAwardsCount: 0, VisibleUserAwards: [],
} as UserAwards
const steam = (id: number, done: number) =>
  ({ id, title: `Steam ${id}`, imageIcon: '', maxPossible: 10, numAwarded: done, pctWon: done * 10, playtimeForever: 60, achievementsLoaded: true, hasStats: true }) as SteamGameProgress

test('a tile per platform, each with its headline and its bar with counts', () => {
  render(<CollectionNumbers awards={awards} steamGames={[steam(1, 10), steam(2, 4)]} />)
  expect(screen.getByRole('heading', { name: en.cards.yourNumbers })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'RetroAchievements' })).toHaveTextContent('7')
  const steamTile = screen.getByRole('region', { name: 'Steam' })
  expect(steamTile).toHaveTextContent('1')
  // Side by side, the distribution heading would repeat on every tile: it is left out, the counts stay.
  expect(steamTile).not.toHaveTextContent(en.charts.completionDistTitle)
  expect(steamTile).toHaveTextContent('100%1')
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

test('the selected platform is announced and can be cleared or switched', () => {
  const onSelect = jest.fn()
  render(<CollectionNumbers awards={awards} psnGames={[psnGameFixture()]} selected="psn" onSelect={onSelect} />)
  expect(screen.getByRole('button', { name: 'PlayStation', pressed: true })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Only PlayStation across the page')
  fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
  expect(onSelect).toHaveBeenCalledWith('psn')
  fireEvent.click(screen.getByRole('button', { name: 'RetroAchievements', pressed: false }))
  expect(onSelect).toHaveBeenLastCalledWith('ra')
})

test('the home filter announces its section scope', () => {
  render(<CollectionNumbers awards={null} steamGames={[steam(1, 10)]} selected="steam" onSelect={jest.fn()} scope="section" />)
  expect(screen.getByRole('status')).toHaveTextContent('Only Steam in this section')
})

test('a platform with nothing to say is left out', () => {
  render(<CollectionNumbers awards={null} steamGames={[]} />)
  expect(screen.queryByRole('region', { name: 'RetroAchievements' })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Steam' })).not.toBeInTheDocument()
})

test('PSN and Xbox get their own tiles when linked', () => {
  render(
    <CollectionNumbers
      awards={null}
      psnGames={[psnGameFixture({ pctWon: 100, earned: { bronze: 1, silver: 0, gold: 0, platinum: 0 }, defined: { bronze: 1, silver: 0, gold: 0, platinum: 0 } })]}
      xboxGames={[xboxGameFixture()]}
    />,
  )
  expect(screen.getByRole('region', { name: 'PlayStation' })).toHaveTextContent('1')
  expect(screen.getByRole('region', { name: 'Xbox' })).toBeInTheDocument()
})

test('one play-time total across Steam, PlayStation and Xbox, and none when none of them reports any', () => {
  const { rerender } = render(
    <CollectionNumbers
      awards={awards}
      steamGames={[steam(1, 10)]}
      psnGames={[psnGameFixture({ playtimeMinutes: 120, playedAs: ['A'] })]}
      xboxGames={[xboxGameFixture({ playtimeMinutes: 180 })]}
    />,
  )
  // 60 + 120 + 180 minutes
  const region = screen.getByRole('region', { name: en.steam.totalPlaytime })
  expect(region).toHaveTextContent(formatPlaytime(360, en.steam, 'en'))
  expect(region).toHaveTextContent(en.cards.playtimeSources)
  rerender(<CollectionNumbers awards={awards} />)
  expect(screen.queryByRole('region', { name: en.steam.totalPlaytime })).not.toBeInTheDocument()
})

test("RA's known hours are added to the total, and the total waits for them instead of jumping (#227)", () => {
  ;(useRaPlaytime as jest.Mock).mockReturnValue({ minutes: 600, isLoading: false })
  const { rerender } = render(<CollectionNumbers awards={awards} steamGames={[steam(1, 10)]} />)
  // 60 of Steam + 600 of RetroAchievements
  expect(screen.getByRole('region', { name: en.steam.totalPlaytime })).toHaveTextContent(formatPlaytime(660, en.steam, 'en'))
  ;(useRaPlaytime as jest.Mock).mockReturnValue({ minutes: null, isLoading: true })
  rerender(<CollectionNumbers awards={awards} steamGames={[steam(1, 10)]} />)
  expect(screen.queryByRole('region', { name: en.steam.totalPlaytime })).not.toBeInTheDocument()
  expect(screen.getByRole('status', { name: en.steam.totalPlaytime })).toBeInTheDocument()
})

test("a player with only RA hours still gets the total", () => {
  ;(useRaPlaytime as jest.Mock).mockReturnValue({ minutes: 120, isLoading: false })
  render(<CollectionNumbers awards={awards} />)
  expect(screen.getByRole('region', { name: en.steam.totalPlaytime })).toHaveTextContent(formatPlaytime(120, en.steam, 'en'))
})
