jest.mock('@/hooks/useUserAwards', () => ({ useUserAwards: jest.fn() }))

import { render, screen, fireEvent } from '@testing-library/react'
import DayAchievementsModal from './DayAchievementsModal'
import { useUserAwards } from '@/hooks/useUserAwards'
import { en } from '@/translations/en'
import type { RecentAchievement } from '@/types/types'

const DAY = '2024-01-15'

function ach(over: Partial<RecentAchievement> = {}): RecentAchievement {
  return {
    Date: `${DAY} 12:00:00`, HardcoreMode: '1', AchievementID: 1, Title: 'Triforce', Description: '', BadgeName: '123',
    Points: 25, GameID: 1, GameTitle: 'Zelda', ConsoleName: 'SNES', ...over,
  }
}

const MASTERY = {
  AwardType: 'Mastery/Completion', AwardData: 1, AwardDataExtra: 1, AwardedAt: `${DAY}T12:00:00Z`,
  Title: 'Zelda', ConsoleName: 'SNES', ImageIcon: '/Images/1.png',
}

beforeEach(() => {
  ;(useUserAwards as jest.Mock).mockReturnValue({ awards: { VisibleUserAwards: [MASTERY] } })
})

test('lists the day’s RA unlocks with points and the day’s mastery awards', () => {
  render(<DayAchievementsModal date={DAY} achievements={[ach(), ach({ AchievementID: 2, Date: '2024-01-16 10:00:00' })]} onClose={jest.fn()} />)
  expect(screen.getByText('Triforce')).toBeInTheDocument()
  expect(screen.getByText('25 points')).toBeInTheDocument()
  expect(screen.getByText(en.streak.mastery)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Triforce/ }).getAttribute('href')).toBe('/gameInfo/1')
  expect(screen.getByRole('img', { name: 'Triforce' }).getAttribute('src')).toBe('https://media.retroachievements.org/Badge/123.png')
})

test('mixes Steam unlocks in: no points for them, and RA awards still show', () => {
  const steam = ach({ Title: 'Win', GameID: 620, GameTitle: 'Portal 2', Points: 0, BadgeName: '', Source: 'steam', BadgeUrl: 'https://cdn/win.jpg' })
  render(<DayAchievementsModal date={DAY} achievements={[ach(), steam]} onClose={jest.fn()} />)
  expect(screen.queryByText('0pts')).not.toBeInTheDocument()
  expect(screen.getByText('25 points')).toBeInTheDocument()
  expect(screen.getByText(en.streak.mastery)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Win/ }).getAttribute('href')).toBe('/steamGame/620')
  expect(screen.getByRole('img', { name: 'Win' }).getAttribute('src')).toBe('https://cdn/win.jpg')
})

test('says so on an empty day, and closes', () => {
  ;(useUserAwards as jest.Mock).mockReturnValue({ awards: null })
  const onClose = jest.fn()
  render(<DayAchievementsModal date="2024-02-01" achievements={[ach()]} onClose={onClose} />)
  expect(screen.getByText(en.dayModal.empty)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(onClose).toHaveBeenCalled()
})

test('the head names the day with its weekday in the one format, and the footer counts in the right plural', () => {
  render(<DayAchievementsModal date={DAY} achievements={[ach()]} onClose={jest.fn()} />)
  expect(screen.getByText('Monday, Jan 15, 2024')).toBeInTheDocument()
  const footer = [...document.querySelectorAll('p.text-xs')].pop()!
  expect(footer).toHaveTextContent('1 achievement, 1 completion')
  expect(footer).not.toHaveTextContent(/1 achievements|1 completions/)
})

test('the mastery award is a Tag in the hardcore tone; its picture has no alt (the title is beside it)', () => {
  render(<DayAchievementsModal date={DAY} achievements={[ach()]} onClose={jest.fn()} />)
  expect(screen.getByText(en.streak.mastery).className).toMatch(/text-hardcore/)
  expect(screen.getByText(en.achievement.hardcoreShort).className).toMatch(/text-hardcore/)
  expect(screen.queryByRole('img', { name: 'Zelda' })).not.toBeInTheDocument()
})

test('the day is grouped by game: each game once with its platform, its achievements under it without repeating it', () => {
  const steam = ach({ AchievementID: 3, Title: 'Win', GameID: 620, GameTitle: 'Portal 2', Points: 0, BadgeName: '', Source: 'steam' })
  render(<DayAchievementsModal date={DAY} achievements={[ach(), ach({ AchievementID: 2, Title: 'Sword' }), steam]} onClose={jest.fn()} />)
  expect(screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent).sort()).toEqual(['Portal 2', 'Zelda'])
  expect(screen.getByRole('region', { name: 'Zelda' })).toHaveTextContent('SNES')
  expect(screen.getByRole('region', { name: 'Portal 2' })).toHaveTextContent('Steam')
})

describe('utc: the day is the UTC day Vault Points count by', () => {
  // These unlocks straddle midnight UTC. The local calendar depends on the test process time zone.
  const late = ach({ AchievementID: 4, Title: 'Late', Date: '2024-01-15 23:30:00' })
  const early = ach({ AchievementID: 5, Title: 'Early', Date: '2024-01-16 00:30:00' })

  test('both unlocks of the UTC day are listed, though the reader\'s calendar splits them over two days', () => {
    render(<DayAchievementsModal date="2024-01-15" achievements={[late, early]} utc onClose={jest.fn()} />)
    expect(screen.getByText('Late')).toBeInTheDocument()
    expect(screen.queryByText('Early')).not.toBeInTheDocument()
  })

  test('without it the reader\'s own day decides', () => {
    const localDay = (date: string) => {
      const d = new Date(date.replace(' ', 'T') + 'Z')
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
    }
    const day = localDay(late.Date)
    render(<DayAchievementsModal date={day} achievements={[late, early]} onClose={jest.fn()} />)
    expect(screen.getByText('Late')).toBeInTheDocument()
    expect(Boolean(screen.queryByText('Early'))).toBe(localDay(early.Date) === day)
  })

  test('the awards are matched on their UTC day too', () => {
    ;(useUserAwards as jest.Mock).mockReturnValue({ awards: { VisibleUserAwards: [{ ...MASTERY, AwardedAt: '2024-01-15T23:30:00Z' }] } })
    render(<DayAchievementsModal date="2024-01-15" achievements={[]} utc onClose={jest.fn()} />)
    expect(screen.getByText(en.streak.mastery)).toBeInTheDocument()
  })
})
