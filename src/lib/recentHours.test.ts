jest.mock('@/lib/playtimeDays', () => ({ loadPlaytimeWindow: jest.fn() }))
jest.mock('@/lib/psnStore', () => ({ loadPsnPlayer: jest.fn() }))

import { loadPlaytimeWindow } from '@/lib/playtimeDays'
import { loadPsnPlayer } from '@/lib/psnStore'
import { loadRecentHours } from './recentHours'

const window = loadPlaytimeWindow as jest.Mock
const player = loadPsnPlayer as jest.Mock
const NOW = Date.UTC(2026, 10, 25, 12)

const rows = (key: string, ...totals: Array<[string, number]>) => totals.map(([day, minutes]) => ({ gameKey: key, day, minutes }))

beforeEach(() => {
  jest.clearAllMocks()
  window.mockResolvedValue([])
})

test('asks each platform for the last 30 days, ending today (UTC)', async () => {
  await loadRecentHours(7, null, NOW)
  expect(window).toHaveBeenCalledWith(7, 'ra', '2026-10-26', '2026-11-25')
  expect(window).toHaveBeenCalledWith(7, 'steam', '2026-10-26', '2026-11-25')
})

test('minutes are the rise over the baseline, sorted descending', async () => {
  window.mockImplementation(async (_u: number, source: string) =>
    source === 'steam'
      ? [...rows('10', ['2026-10-20', 100], ['2026-11-20', 130]), ...rows('620', ['2026-10-20', 50], ['2026-11-20', 350])]
      : [],
  )
  const hours = await loadRecentHours(7, null, NOW)
  expect(hours.steam).toEqual([{ gameKey: '620', minutes: 300 }, { gameKey: '10', minutes: 30 }])
  expect(hours.ra).toEqual([])
})

test('a first row inside the window is a baseline, not played time', async () => {
  window.mockResolvedValue(rows('5', ['2026-11-21', 600]))
  expect((await loadRecentHours(7, null, NOW)).ra).toEqual([])
})

test('at most 20 games, the most played first', async () => {
  const many = Array.from({ length: 25 }, (_, i) => rows(String(i), ['2026-10-20', 0], ['2026-11-20', i + 1])).flat()
  window.mockImplementation(async (_u: number, source: string) => (source === 'ra' ? many : []))
  const { ra } = await loadRecentHours(7, null, NOW)
  expect(ra).toHaveLength(20)
  expect(ra[0]).toEqual({ gameKey: '24', minutes: 25 })
})

test('PSN takes the title and icon from the stored enrichment', async () => {
  window.mockImplementation(async (_u: number, source: string) =>
    source === 'psn' ? [...rows('CUSA1_00', ['2026-10-20', 10], ['2026-11-20', 70]), ...rows('CUSA2_00', ['2026-10-20', 0], ['2026-11-20', 5])] : [],
  )
  player.mockResolvedValue({ enrichment: { played: [{ titleId: 'CUSA1_00', name: 'Ezio Collection', iconUrl: 'https://i/1.png' }] } })
  const { psn } = await loadRecentHours(7, 'acc', NOW)
  expect(player).toHaveBeenCalledWith('acc')
  expect(psn).toEqual([
    { gameKey: 'CUSA1_00', minutes: 60, title: 'Ezio Collection', iconUrl: 'https://i/1.png' },
    { gameKey: 'CUSA2_00', minutes: 5, title: undefined, iconUrl: null },
  ])
})

test('no PSN account is no PSN rows and no read of it', async () => {
  const hours = await loadRecentHours(7, null, NOW)
  expect(hours.psn).toEqual([])
  expect(window).not.toHaveBeenCalledWith(7, 'psn', expect.anything(), expect.anything())
  expect(player).not.toHaveBeenCalled()
})

test('a table that cannot be read throws', async () => {
  window.mockRejectedValue(new Error('down'))
  await expect(loadRecentHours(7, null, NOW)).rejects.toThrow('down')
})
