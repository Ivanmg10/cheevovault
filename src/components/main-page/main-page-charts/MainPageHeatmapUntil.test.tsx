import { fireEvent, render, screen } from '@testing-library/react'
import MainPageHeatmap from './MainPageHeatmap'
import { groupByDays } from '@/utils/utils'
import type { RecentAchievement } from '@/types/types'

const WEEKS = 53

const unlock = (date: string): RecentAchievement => ({
  AchievementID: 1, Date: `${date} 12:00:00`, HardcoreMode: '0', Title: 'T', Description: '', BadgeName: 'b', Points: 5, GameID: 1, GameTitle: 'Zelda', ConsoleName: 'SNES',
})

beforeEach(() => {
  jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(150)
})

afterEach(() => jest.restoreAllMocks())

test('the card width sets the square cells and the grid gives the box its height', () => {
  jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1064)
  render(<MainPageHeatmap achievements={[]} />)
  const box = screen.getByTestId('heatmap-box')
  expect(box).not.toHaveClass('flex-1')
  expect(box).not.toHaveClass('min-h-37')
  expect(box.firstElementChild).not.toHaveClass('absolute')
  expect(box.querySelector('[data-count]')?.parentElement?.style.gridTemplateRows).toBe('repeat(7, 17px)')
})

test('a narrow box opens at the end of the full year', () => {
  jest.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
    return parseInt(this.querySelector<HTMLElement>('.mx-auto')?.style.width ?? '0', 10)
  })
  render(<MainPageHeatmap achievements={[]} />)
  const box = screen.getByTestId('heatmap-box')
  expect(box.querySelectorAll('[data-count]')).toHaveLength(WEEKS * 7)
  const scroller = box.firstElementChild!
  expect(scroller).toHaveClass('overflow-x-auto')
  expect(scroller.scrollLeft).toBe(1057)
})

describe('a calendar that ends before today', () => {
  // A Wednesday: the last column is the week of that day, not of today.
  const until = new Date(2024, 5, 12, 12)

  test('shows the days up to that one, with the unlocks of that time', () => {
    render(<MainPageHeatmap achievements={[unlock('2024-06-10'), unlock('2024-06-10'), unlock('2024-06-12')]} until={until} title="Activity in this game" />)
    const cells = [...document.querySelectorAll('[data-date]')] as HTMLElement[]
    const last = cells.filter((c) => c.dataset.date).at(-1)!
    expect(last.dataset.date).toBe('2024-06-12')
    expect(cells.find((c) => c.dataset.date === '2024-06-10')!.dataset.count).toBe('2')
  })

  test('positions the day tooltip outside the scroller and hides it on scroll', () => {
    render(<MainPageHeatmap achievements={[unlock('2024-06-12')]} until={until} />)
    const box = screen.getByTestId('heatmap-box')
    jest.spyOn(box, 'getBoundingClientRect').mockReturnValue(new DOMRect(50, 80, 150, 200))
    fireEvent.mouseMove(box.querySelector('[data-date="2024-06-12"]')!, { clientX: 100, clientY: 120 })
    const tooltip = screen.getByText(/Jun 12.*: 1 achievement/i)
    expect(tooltip.parentElement).toBe(box)
    expect(tooltip).toHaveStyle({ display: 'block', left: '62px', top: '4px' })
    fireEvent.scroll(box.firstElementChild!)
    expect(tooltip).toHaveStyle({ display: 'none' })
  })

  test('counts back a year with three empty slots after Wednesday', () => {
    render(<MainPageHeatmap achievements={[]} until={until} />)
    expect(document.querySelectorAll('[data-date]')).toHaveLength(365)
    expect(document.querySelectorAll('[data-count]')[WEEKS * 7 - 4]).toHaveAttribute('data-date', '2024-06-12')
  })

  test('has the title it was given, and says it to assistive technology', () => {
    render(<MainPageHeatmap achievements={[unlock('2024-06-12')]} until={until} title="Activity in this game" />)
    expect(screen.getAllByText('Activity in this game').length).toBeGreaterThan(0)
    expect(screen.getByRole('group', { name: /^Activity in this game: 1/ })).toBeInTheDocument()
  })
})

describe('groupByDays', () => {
  test('counts back from the day given, not from today', () => {
    const days = groupByDays([unlock('2024-06-11')], 3, new Date(2024, 5, 12, 12))
    expect(days.map((d) => d.date)).toEqual(['2024-06-10', '2024-06-11', '2024-06-12'])
    expect(days.map((d) => d.count)).toEqual([0, 1, 0])
  })
})
