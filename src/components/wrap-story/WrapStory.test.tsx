import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { wrapYear } from '@/utils/wrap'
import { storyScreens } from '@/utils/wrapStory'
import { buildWrapView } from '@/utils/wrapView'
import type { WrapSnapshot } from '@/types/wrap'
import { CURTAIN_MS } from '@/hooks/useWelcomeSteps'
import WrapStory from './WrapStory'

jest.mock('@/hooks/useRaBoxArt', () => ({ useRaBoxArt: () => ({}) }))
jest.mock('@/hooks/useImageTint', () => ({ useImageTint: () => null, NEUTRAL_TINT: '148 163 184' }))
jest.mock('@/hooks/useAuthSession', () => ({ useAuthSession: () => ({ status: 'authenticated' }) }))
let mockReduced = false
jest.mock('framer-motion', () => ({ ...jest.requireActual('framer-motion'), useReducedMotion: () => mockReduced }))

const fetchMock = jest.fn()
const year = wrapYear(2026)!
const bar = () => within(screen.getByRole('navigation', { name: 'Acts of the story' }))
const live = () => document.querySelector('[aria-live="polite"]')?.textContent ?? ''
const curtain = () => document.body.querySelector('[aria-hidden="true"].fixed.inset-0')
const stage = () => document.querySelector('[data-overflow], section > div.overflow-y-auto') as HTMLElement

function open(over: { snapshot?: WrapSnapshot; replay?: boolean } = {}) {
  const onClose = jest.fn()
  render(<WrapStory snapshot={over.snapshot ?? wrapSnapshot()} year={year} replay={over.replay ?? false} onClose={onClose} />)
  return { onClose }
}

/** Every move at once, so a test can walk the whole story without waiting for a curtain. */
const walk = (steps: number) => {
  for (let i = 0; i < steps; i++) fireEvent.keyDown(window, { key: 'ArrowRight' })
}

beforeEach(() => {
  mockReduced = false
  fetchMock.mockReset()
  fetchMock.mockResolvedValue({ ok: true, status: 200 })
  global.fetch = fetchMock as unknown as typeof fetch
  jest.spyOn(console, 'error').mockImplementation(() => {})
})
beforeAll(() => jest.useFakeTimers({ now: new Date('2026-12-26T12:00:00Z') }))
afterAll(() => jest.useRealTimers())

describe('moving through it', () => {
  test('opens on the intro: the story is a named section, the position and the screen announced politely', () => {
    open()
    expect(screen.getByRole('region', { name: 'Your year in CheevoVault, the story' })).toBeInTheDocument()
    expect(live()).toMatch(/^1 of \d+\. Year in review$/)
    expect(screen.getByRole('heading', { level: 1, name: 'Your 2026' })).toBeInTheDocument()
    expect(screen.getByText('Tap to continue.')).toBeInTheDocument()
  })

  test('the arrows, Space and Enter go on and back inside an act, with no curtain', () => {
    open()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(live()).toContain('This year you earned')
    expect(curtain()).toBeNull()
    fireEvent.keyDown(document.body, { key: ' ' })
    expect(live()).toMatch(/^3 of \d+\. Where$/)
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(live()).toMatch(/^1 of /)
    fireEvent.keyDown(document.body, { key: 'Enter' })
    expect(live()).toMatch(/^2 of /)
  })

  test('the screen slides in from the right going on and from the left going back', () => {
    open()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(stage().firstElementChild).toHaveClass('enter-slide')
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(stage().firstElementChild).toHaveClass('enter-slide-back')
  })

  test('the bar has a real, labelled button for previous and next, and the first has nothing before it', () => {
    open()
    expect(bar().getByRole('button', { name: 'Previous screen' })).toBeDisabled()
    fireEvent.click(bar().getByRole('button', { name: 'Next screen' }))
    expect(live()).toMatch(/^2 of /)
    fireEvent.click(bar().getByRole('button', { name: 'Previous screen' }))
    expect(live()).toMatch(/^1 of /)
  })

  test('the right half of the screen goes on and the left half goes back, as two labelled buttons', () => {
    open()
    const [leftZone, rightZone] = [screen.getAllByRole('button', { name: 'Previous screen', hidden: true })[1], screen.getAllByRole('button', { name: 'Next screen', hidden: true })[1]]
    fireEvent.click(rightZone)
    expect(live()).toMatch(/^2 of /)
    fireEvent.click(leftZone)
    expect(live()).toMatch(/^1 of /)
  })

  test('the bar says where you are in words (aria-current), and an act jumps to its first screen under the curtain', () => {
    open()
    expect(bar().getByRole('button', { name: 'Your year' })).toHaveAttribute('aria-current', 'step')
    fireEvent.click(bar().getByRole('button', { name: 'Your pace' }))
    expect(curtain()).not.toBeNull()
    act(() => jest.advanceTimersByTime(CURTAIN_MS))
    expect(curtain()).toBeNull()
    expect(live()).toContain('Your best day')
    expect(bar().getByRole('button', { name: 'Your pace' })).toHaveAttribute('aria-current', 'step')
    expect(bar().getByRole('button', { name: 'Your year' })).not.toHaveAttribute('aria-current')
  })

  test('moves are ignored while the curtain passes', () => {
    open()
    fireEvent.click(bar().getByRole('button', { name: 'Your games' }))
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    act(() => jest.advanceTimersByTime(CURTAIN_MS))
    expect(live()).toContain('Your game of the year, by achievements')
  })
})

describe('what is on each screen', () => {
  test('every screen of the owner\'s year draws something, one per step, in the order the story lists them', () => {
    mockReduced = true
    open()
    const total = storyScreens(buildWrapView(wrapSnapshot())).length
    for (let i = 1; i <= total; i++) {
      expect(live()).toMatch(new RegExp(`^${i} of ${total}\\.`))
      expect(stage().textContent?.trim().length).toBeGreaterThan(0)
      walk(1)
    }
  })

  test('a screen with no data is skipped, never drawn empty: a Steam-only year has no split, no finished, no comparisons', () => {
    mockReduced = true
    const full = wrapSnapshot()
    open({ snapshot: wrapSnapshot({ platforms: ['steam'], unlocks: full.unlocks.filter((u) => u[1] === 'steam'), games: full.games.filter((g) => g.source === 'steam'), completed: [], ra: undefined, psn: undefined, comparisons: {}, rarest: [], points: { total: 0, bySource: {}, months: Array(12).fill(0) } }) })
    const seen: string[] = []
    for (let i = 0; i < 40 && !screen.queryByRole('button', { name: 'See your whole year' }); i++) {
      seen.push(live())
      walk(1)
    }
    const text = seen.join('|')
    for (const gone of ['Where', 'Fully finished', 'Compared with CheevoVault', 'Vault Points of the year', 'Hardcore or softcore']) expect(text).not.toContain(gone)
    expect(text).toContain('Steam: Rarity')
  })

  test('a screen is a block shown alone: no card around it, and nothing is drawn twice', () => {
    mockReduced = true
    open()
    walk(1)
    const block = screen.getByRole('region', { name: 'This year you earned' })
    expect(block).not.toHaveClass('p-5', 'bg-bg-card')
    expect(screen.getAllByRole('region', { name: 'This year you earned' })).toHaveLength(1)
  })
})

describe('the end and leaving', () => {
  const toTheEnd = () => {
    const total = storyScreens(buildWrapView(wrapSnapshot())).length
    walk(total - 1)
  }

  test('the end offers "Share your year" and "See your whole year"; going there marks the story seen once and hands back the page', async () => {
    mockReduced = true
    const { onClose } = open()
    toTheEnd()
    expect(live()).toContain('Until 2027')
    expect(screen.getByRole('button', { name: 'Share your year' })).toBeInTheDocument()
    expect(bar().getByRole('button', { name: 'Next screen' })).toBeDisabled()
    await act(async () => {})
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/wrap/2026/seen', { method: 'POST' })
    fireEvent.click(screen.getByRole('button', { name: 'See your whole year' }))
    await act(async () => {})
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('"Share your year" opens the share dialog over the end: the story under it neither goes back nor leaves', async () => {
    mockReduced = true
    const { onClose } = open()
    toTheEnd()
    fireEvent.click(screen.getByRole('button', { name: 'Share your year' }))
    expect(await screen.findByRole('dialog', { name: 'Your year in one image' })).toBeInTheDocument()
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    expect(live()).toContain('Until 2027')
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    expect(live()).toContain('Until 2027')
  })

  test('"Skip" is always there: it marks the story seen and leaves, from the first screen too', async () => {
    const { onClose } = open()
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    await act(async () => {})
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('Escape is skip', async () => {
    const { onClose } = open()
    fireEvent.keyDown(window, { key: 'Escape' })
    await act(async () => {})
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  test('a replay marks nothing: not at the end, not on "See your whole year", not on "Skip"', async () => {
    mockReduced = true
    const { onClose } = open({ replay: true })
    toTheEnd()
    await act(async () => {})
    fireEvent.click(screen.getByRole('button', { name: 'See your whole year' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    await act(async () => {})
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('a failed mark does not trap the player: the story still closes', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 })
    const { onClose } = open()
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2000)
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(console.error).toHaveBeenCalled()
  })
})

describe('reduced motion', () => {
  test('no curtain at all: an act changes at once, and the figures keep their final number', () => {
    mockReduced = true
    open()
    fireEvent.click(bar().getByRole('button', { name: 'Your games' }))
    expect(curtain()).toBeNull()
    expect(live()).toContain('Your game of the year, by achievements')
    fireEvent.click(bar().getByRole('button', { name: 'Your year' }))
    walk(1)
    expect(screen.getByText((wrapSnapshot().unlocks.length).toLocaleString('en'))).toBeInTheDocument()
  })

  test('the screens still arrive through the entrance class, which the tokens turn into a plain fade', () => {
    mockReduced = true
    open()
    walk(1)
    expect(stage().firstElementChild).toHaveClass('enter-slide')
  })
})

describe('the stage', () => {
  test('takes the year\'s tint on a plain screen and the platform\'s colour in a chapter', () => {
    mockReduced = true
    open()
    const root = screen.getByRole('region', { name: 'Your year in CheevoVault, the story' })
    expect(root.style.backgroundColor).toContain('var(--wrap-a)')
    fireEvent.click(bar().getByRole('button', { name: 'Each platform' }))
    expect(root.style.backgroundColor).toContain('var(--color-ra)')
  })

  test('scales the root font while it is open and gives it back on leaving', () => {
    const { unmount } = render(<WrapStory snapshot={wrapSnapshot()} year={year} replay={false} onClose={jest.fn()} />)
    expect(document.querySelector('style')?.textContent).toContain('var(--wrap-fit, 1)')
    unmount()
    expect(document.documentElement.style.getPropertyValue('--wrap-fit')).toBe('')
  })
})
