jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn() } }))

import pool from '@/lib/db'
import { forgetPlaytime, loadKnownPlaytime, loadPlaytimeRows, loadPlaytimeWindow, MAX_ROWS, playtimeRises, recordPlaytime } from './playtimeDays'

const query = pool.query as jest.Mock
const NOW = Date.UTC(2026, 10, 21, 23, 30)

beforeEach(() => {
  jest.clearAllMocks()
  query.mockResolvedValue({ rows: [] })
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => { (console.error as jest.Mock).mockRestore() })

describe('playtimeRises', () => {
  test('a new game is its baseline row, a rise a row, the same or fewer minutes nothing', () => {
    const latest = new Map([['same', 100], ['up', 100], ['down', 100]])
    const totals = [
      { gameKey: 'new', minutes: 40 },
      { gameKey: 'same', minutes: 100 },
      { gameKey: 'up', minutes: 130 },
      { gameKey: 'down', minutes: 90 },
    ]
    expect(playtimeRises(latest, totals)).toEqual([{ gameKey: 'new', minutes: 40 }, { gameKey: 'up', minutes: 130 }])
  })

  test('a game listed twice counts once, at its largest total; bad numbers are dropped', () => {
    const totals = [{ gameKey: 'a', minutes: 10 }, { gameKey: 'a', minutes: 30 }, { gameKey: 'b', minutes: NaN }, { gameKey: 'c', minutes: -1 }]
    expect(playtimeRises(new Map(), totals)).toEqual([{ gameKey: 'a', minutes: 30 }])
  })
})

describe('recordPlaytime', () => {
  test('writes the rises for today (UTC) in one insert, then trims to the cap', async () => {
    query.mockResolvedValueOnce({ rows: [{ game_key: '620', minutes: 100 }] })
    await recordPlaytime('7', 'steam', [{ gameKey: '620', minutes: 130 }, { gameKey: '10', minutes: 5 }], NOW)
    expect(query).toHaveBeenCalledTimes(3)
    expect(query.mock.calls[1][0]).toContain('ON CONFLICT (user_id, source, game_key, day) DO UPDATE')
    expect(query.mock.calls[1][1]).toEqual(['7', 'steam', '2026-11-21', ['620', '10'], [130, 5]])
    expect(query.mock.calls[2][1]).toEqual(['7', 'steam', MAX_ROWS])
  })

  test('nothing risen, nothing written; no totals, no query', async () => {
    query.mockResolvedValueOnce({ rows: [{ game_key: '620', minutes: 100 }] })
    await recordPlaytime('7', 'steam', [{ gameKey: '620', minutes: 100 }], NOW)
    expect(query).toHaveBeenCalledTimes(1)
    query.mockClear()
    await recordPlaytime('7', 'steam', [], NOW)
    expect(query).not.toHaveBeenCalled()
  })

  test('a failing table is logged and never thrown', async () => {
    query.mockRejectedValue(new Error('relation "playtime_days" does not exist'))
    await expect(recordPlaytime('7', 'psn', [{ gameKey: 'CUSA1', minutes: 5 }], NOW)).resolves.toBeUndefined()
    expect(console.error).toHaveBeenCalled()
  })
})

test('forgetPlaytime deletes one platform of one user, and never throws', async () => {
  await forgetPlaytime(7, 'psn')
  expect(query).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM playtime_days'), [7, 'psn'])
  query.mockRejectedValue(new Error('down'))
  await expect(forgetPlaytime(7, 'psn')).resolves.toBeUndefined()
})

test('loadPlaytimeRows maps the rows for the reader', async () => {
  query.mockResolvedValue({ rows: [{ game_key: '620', day: '2026-05-01', minutes: 60 }] })
  expect(await loadPlaytimeRows(7, 'steam', '2026-12-31')).toEqual([{ gameKey: '620', day: '2026-05-01', minutes: 60 }])
  expect(query.mock.calls[0][1]).toEqual([7, 'steam', '2026-12-31'])
})

describe('loadPlaytimeWindow', () => {
  test('the window and each game baseline in one query, mapped for the reader', async () => {
    query.mockResolvedValue({ rows: [{ game_key: '620', day: '2026-10-30', minutes: 60 }, { game_key: '620', day: '2026-11-05', minutes: 90 }] })
    expect(await loadPlaytimeWindow(7, 'steam', '2026-10-22', '2026-11-21')).toEqual([
      { gameKey: '620', day: '2026-10-30', minutes: 60 },
      { gameKey: '620', day: '2026-11-05', minutes: 90 },
    ])
    expect(query).toHaveBeenCalledTimes(1)
    const sql = query.mock.calls[0][0] as string
    expect(sql).toContain('day <= $4::date')
    expect(sql).toContain('day >= $3::date')
    expect(sql).toContain('max(p.day)')
    expect(sql).toContain('p.day < $3::date')
    expect(query.mock.calls[0][1]).toEqual([7, 'steam', '2026-10-22', '2026-11-21'])
  })

  test('a table that cannot be read throws', async () => {
    query.mockRejectedValue(new Error('no table'))
    await expect(loadPlaytimeWindow(7, 'ra', '2026-10-22', '2026-11-21')).rejects.toThrow('no table')
  })
})

describe('loadKnownPlaytime', () => {
  test('the latest row of each game and their sum, for one person and platform', async () => {
    query.mockResolvedValueOnce({ rows: [{ game_key: '5', minutes: 120 }, { game_key: '9', minutes: 30 }] })
    expect(await loadKnownPlaytime(7, 'ra')).toEqual({ total: 150, games: { '5': 120, '9': 30 } })
    expect(query.mock.calls[0][0]).toContain('DISTINCT ON (game_key)')
    expect(query.mock.calls[0][1]).toEqual([7, 'ra'])
  })

  test('no rows is no hours, and a table that cannot be read throws', async () => {
    expect(await loadKnownPlaytime(7, 'ra')).toEqual({ total: 0, games: {} })
    query.mockRejectedValue(new Error('no table'))
    await expect(loadKnownPlaytime(7, 'ra')).rejects.toThrow('no table')
  })
})
