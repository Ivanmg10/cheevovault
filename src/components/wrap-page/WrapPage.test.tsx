import { fireEvent, render, screen, within } from '@testing-library/react'
import { OWNER, wrapSnapshot } from '@/test-utils/wrapFixtures'
import type { WrapSnapshot } from '@/types/wrap'
import WrapPage from './WrapPage'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))
const mockWrap = jest.fn()
const mockMarkSeen = jest.fn()
jest.mock('@/hooks/useWrapSeen', () => ({ useWrapSeen: () => mockMarkSeen }))
jest.mock('@/hooks/useImageTint', () => ({ useImageTint: () => null, NEUTRAL_TINT: '148 163 184' }))
jest.mock('@/hooks/useWrap', () => ({ useWrap: () => mockWrap() }))

const read = (over: object = {}) => ({ wrap: null, isLoading: false, notReady: false, error: false, refetch: jest.fn(), ...over })
// A wrap whose story was seen opens on the page; `storySeenAt: null` is the first visit, which opens the story.
const loaded = (snapshot: WrapSnapshot, storySeenAt: string | null = '2026-12-25T10:00:00.000Z') => read({ wrap: { data: snapshot, storySeenAt } })

// A date shows its year only when it is not this one: the clock is fixed, so the test says the same next year.
beforeAll(() => jest.useFakeTimers({ now: new Date('2026-12-26T12:00:00Z') }))
afterAll(() => jest.useRealTimers())
beforeEach(() => {
  mockWrap.mockReset()
  mockMarkSeen.mockReset()
})

describe('its states', () => {
  test('on its way it shows its own skeleton, announced as loading, in the year\'s colours', () => {
    mockWrap.mockReturnValue(read({ isLoading: true }))
    const { container } = render(<WrapPage year={2026} />)
    expect(screen.getByRole('status', { name: 'Loading your year' })).toHaveAttribute('aria-busy', 'true')
    expect(container.firstElementChild).toHaveClass('wrap-root')
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--wrap-a')).toBe('#6ff0de')
  })

  test('before the snapshot exists it says so and asks for nothing', () => {
    mockWrap.mockReturnValue(read({ notReady: true }))
    render(<WrapPage year={2026} />)
    expect(screen.getByText('Your wrap is not ready yet')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('with the preview on, the not-ready state offers to build it now', () => {
    mockWrap.mockReturnValue(read({ notReady: true, preview: true }))
    render(<WrapPage year={2026} />)
    expect(screen.getByRole('button', { name: 'Prepare my wrap now' })).toBeInTheDocument()
  })

  test('a failed read says so, with a retry that asks again', () => {
    const refetch = jest.fn()
    mockWrap.mockReturnValue(read({ error: true, refetch }))
    render(<WrapPage year={2026} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load your year')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalled()
  })

  test('a year with no colours is drawn without them rather than failing', () => {
    mockWrap.mockReturnValue(read({ isLoading: true }))
    const { container } = render(<WrapPage year={2040} />)
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--wrap-a')).toBe('')
  })
})

describe('the owner\'s year', () => {
  beforeEach(() => mockWrap.mockReturnValue(loaded(wrapSnapshot())))

  test('a real wrap carries no preview notice; a preview says up to which day it holds and that the real one is on 24 December', () => {
    const { unmount } = render(<WrapPage year={2026} />)
    expect(screen.queryByText(/^Preview with your data/)).not.toBeInTheDocument()
    unmount()
    mockWrap.mockReturnValue(loaded(wrapSnapshot({ pass: 0, builtAt: '2026-11-22T12:00:00.000Z' })))
    render(<WrapPage year={2026} />)
    expect(screen.getByRole('status')).toHaveTextContent('Preview with your data up to Nov 22. The real wrap is made on 24 December.')
  })

  test('opens with the year\'s title, who sees it, and the platforms', () => {
    render(<WrapPage year={2026} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Your 2026' })).toBeInTheDocument()
    expect(screen.getByText('From 1 Jan to 24 Dec, on RetroAchievements, PlayStation, and Steam. Only you see it.')).toBeInTheDocument()
  })

  test('has the five acts, numbered, in the plan\'s order', () => {
    render(<WrapPage year={2026} />)
    const acts = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(acts).toEqual(['Your year', 'Your games', 'Your pace', 'Each platform', 'Your place', 'Until 2027'])
    expect(screen.getByText('Act 1')).toBeInTheDocument()
    expect(screen.getByText('Act 5')).toBeInTheDocument()
  })

  test('your year: the year\'s figure, the games played and the new ones', () => {
    render(<WrapPage year={2026} />)
    const block = screen.getByRole('region', { name: 'This year you earned' })
    expect(within(block).getByText((OWNER.total).toLocaleString('en'))).toBeInTheDocument()
    expect(within(block).getByText('Games played')).toBeInTheDocument()
    expect(within(block).getByText('New games')).toBeInTheDocument()
    expect(within(block).getByText('A trophy counts as an achievement.')).toBeInTheDocument()
  })

  test('your games: by achievements, by hours (with since when) and fully finished', () => {
    render(<WrapPage year={2026} />)
    expect(screen.getByRole('region', { name: 'Your game of the year, by achievements' })).toBeInTheDocument()
    const hours = screen.getByRole('region', { name: 'Your game of the year, by hours' })
    expect(within(hours).getByText('Assassin\'s Creed The Ezio Collection')).toBeInTheDocument()
    expect(within(hours).getByText(/Hours are counted from Nov 21./)).toBeInTheDocument()
    const finished = screen.getAllByRole('region', { name: 'Fully finished' })
    expect(finished.length).toBeGreaterThan(0)
  })

  test('your pace: the best day, the streak, the hours, the calendar, the ends and the rarest', () => {
    render(<WrapPage year={2026} />)
    for (const name of ['Your best day', 'Your longest streak', 'When you play', 'Your year, day by day', 'The first and the last', 'The rarest of your year']) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument()
    }
  })

  test('each platform has its chapter, in the order of its volume, and what only it has', () => {
    render(<WrapPage year={2026} />)
    const chapters = screen.getAllByRole('region', { name: /^Each platform \(/ }).map((r) => r.textContent)
    expect(chapters[0]).toContain('RetroAchievements')
    expect(chapters[1]).toContain('PlayStation')
    expect(chapters[2]).toContain('Steam')
    for (const name of ['Most achievements', 'Hardcore or softcore', 'The most valuable achievement', 'Your consoles', 'By grade', 'PS4 or PS5', 'Rarity']) {
      expect(screen.getByRole('region', { name })).toBeInTheDocument()
    }
    expect(screen.getAllByRole('region', { name: 'Most played' })).toHaveLength(2)
    expect(screen.queryByText('Your Xbox year')).not.toBeInTheDocument()
  })

  test('your place: the comparisons with the share in the year\'s ink, the points and the archetype', () => {
    render(<WrapPage year={2026} />)
    const place = screen.getByRole('region', { name: 'Compared with CheevoVault' })
    expect(place).toHaveTextContent('More achievements than 97 % of CheevoVault players')
    expect(within(place).getByText('97 %')).toHaveClass('text-wrap-ink')
    expect(screen.getByRole('region', { name: 'Vault Points of the year' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Your style' })).toBeInTheDocument()
  })

  test('the one button is "Watch the story again": the share image is a later slice, so nothing stands in for it', () => {
    render(<WrapPage year={2026} />)
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Watch the story again'])
  })
})

describe('a short year is a short page, never an empty one', () => {
  test('a Steam-only player: one chapter, no split, no comparisons, no platinum or hardcore blocks', () => {
    const full = wrapSnapshot()
    mockWrap.mockReturnValue(
      loaded(
        wrapSnapshot({
          platforms: ['steam'],
          unlocks: full.unlocks.filter((u) => u[1] === 'steam'),
          games: full.games.filter((g) => g.source === 'steam'),
          completed: [],
          ra: undefined,
          psn: undefined,
          comparisons: {},
          rarest: [],
          points: { total: 0, bySource: {}, months: Array(12).fill(0) },
        }),
      ),
    )
    render(<WrapPage year={2026} />)
    expect(screen.getAllByRole('region', { name: /^Each platform \(/ })).toHaveLength(1)
    for (const gone of ['Where', 'Fully finished', 'Compared with CheevoVault', 'Vault Points of the year', 'Hardcore or softcore', 'By grade', 'The rarest of your year']) {
      expect(screen.queryByRole('region', { name: gone })).not.toBeInTheDocument()
    }
    expect(screen.getByRole('region', { name: 'Rarity' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Your style' })).toBeInTheDocument()
  })

  test('a player who began this year keeps the year as the title and gets the day they began', () => {
    const full = wrapSnapshot()
    mockWrap.mockReturnValue(loaded(wrapSnapshot({ joinedThisYear: true, unlocks: full.unlocks.filter((u) => u[0] > Date.UTC(2026, 9, 1) / 1000), hoursSince: null })))
    render(<WrapPage year={2026} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Your 2026' })).toBeInTheDocument()
    expect(screen.getByText(/Since your first achievement, on/)).toBeInTheDocument()
    expect(screen.getByText(/All of them, since/)).toBeInTheDocument()
  })

  test('a player with no unlocks still gets the page and its end, with the acts that have something', () => {
    mockWrap.mockReturnValue(loaded(wrapSnapshot({ unlocks: [], games: [], completed: [], rarest: [], platforms: [], gamesPlayed: 0, gamesNew: 0, comparisons: {}, ra: undefined, psn: undefined, steam: undefined, points: { total: 0, bySource: {}, months: [] } })))
    render(<WrapPage year={2026} />)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Until 2027' })).toBeInTheDocument()
  })

  test('Xbox appears only when the snapshot has it', () => {
    const full = wrapSnapshot()
    const xboxUnlocks = Array.from({ length: 40 }, (_, i): WrapSnapshot['unlocks'][number] => [Date.UTC(2026, 5, 1 + (i % 20), 12) / 1000, 'xbox', 900, `x${i}`])
    mockWrap.mockReturnValue(loaded(wrapSnapshot({ xbox: { unlocks: 40, games: 3 }, platforms: ['ra', 'psn', 'steam', 'xbox'], unlocks: [...full.unlocks, ...xboxUnlocks] })))
    render(<WrapPage year={2026} />)
    expect(screen.getByText('Your Xbox year')).toBeInTheDocument()
  })
})

describe('the story and the page', () => {
  const story = () => screen.findByRole('region', { name: 'Your year in CheevoVault, the story' })

  test('the first visit opens the story, full screen, and not the page behind it', async () => {
    mockWrap.mockReturnValue(loaded(wrapSnapshot(), null))
    render(<WrapPage year={2026} />)
    expect(await story()).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2, name: 'Your year' })).not.toBeInTheDocument()
  })

  test('a preview that was not seen follows the same rule', async () => {
    mockWrap.mockReturnValue(loaded(wrapSnapshot({ pass: 0, builtAt: '2026-11-22T12:00:00.000Z' }), null))
    render(<WrapPage year={2026} />)
    expect(await story()).toBeInTheDocument()
  })

  test('once it was seen the page opens, with a button that plays it again without marking anything', async () => {
    mockWrap.mockReturnValue(loaded(wrapSnapshot()))
    render(<WrapPage year={2026} />)
    expect(screen.queryByRole('region', { name: 'Your year in CheevoVault, the story' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Watch the story again' }))
    expect(await story()).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Your 2026' })).toBeInTheDocument()
    expect(mockMarkSeen).not.toHaveBeenCalled()
  })

  test('skipping the first story marks it seen and shows the page, which then stays', async () => {
    mockWrap.mockReturnValue(loaded(wrapSnapshot(), null))
    render(<WrapPage year={2026} />)
    await story()
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(mockMarkSeen).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('region', { name: 'Your year in CheevoVault, the story' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Your year' })).toBeInTheDocument()
  })

  test('the story is never drawn for a year with no colours, and the page is', () => {
    mockWrap.mockReturnValue(loaded(wrapSnapshot(), null))
    render(<WrapPage year={2040} />)
    expect(screen.queryByRole('region', { name: 'Your year in CheevoVault, the story' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })
})
