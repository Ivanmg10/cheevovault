jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn(async () => ({ rows: [], rowCount: 0 })) } }))
jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))
jest.mock('@/lib/steamClient', () => ({ getAppDetails: jest.fn() }))

import pool from '@/lib/db'
import { queryRows } from '@/lib/queryRows'
import { getAppDetails } from '@/lib/steamClient'
import { parseReleaseYear } from '@/utils/utils'
import { recordReleases, recordSteamReleases, steamStoreYear, STEAM_LOOKUPS_PER_PASS, UNKNOWN_RECHECK_DAYS } from './gameRelease'

const insert = pool.query as jest.Mock
const pending = queryRows as jest.Mock
const store = getAppDetails as jest.Mock
const answer = (id: number, date: string | undefined) => ({ [id]: { success: true, data: date === undefined ? {} : { release_date: { coming_soon: false, date } } } })

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

describe('the year a date text holds', () => {
  test.each([
    ['RA, ISO', '1998-03-05', 1998],
    ['RA, a month', 'March 1998', 1998],
    ['Steam, day month year', '15 Jan, 2014', 2014],
    ['Steam, month day year', 'Jan 15, 2014', 2014],
    ['a bare year', '2014', 2014],
    ['a quarter', 'Q4 2020', 2020],
  ])('%s', (_name, text, year) => expect(parseReleaseYear(text)).toBe(year))

  test.each(['Coming soon', 'To be announced', '', undefined, null])('%s has none', (text) => expect(parseReleaseYear(text as string)).toBeNull())
})

describe('recordReleases', () => {
  test('keeps each game once, a known year never replaced by an unknown one', async () => {
    await recordReleases('ra', [{ gameId: 5, year: 1998 }, { gameId: 5, year: 1999 }, { gameId: 6, year: null }])
    const [sql, params] = insert.mock.calls[0]
    expect(sql).toContain('COALESCE(EXCLUDED.year, game_release.year)')
    expect(params).toEqual(['ra', [5, 6], [1999, null]])
  })

  test('nothing to keep asks nothing, and a database failure is logged, never thrown', async () => {
    await recordReleases('ra', [])
    expect(insert).not.toHaveBeenCalled()
    insert.mockRejectedValueOnce(new Error('relation game_release does not exist'))
    await expect(recordReleases('psn', [{ gameId: 1, year: 2001 }])).resolves.toBeUndefined()
    expect(console.error).toHaveBeenCalledWith('[gameRelease] record', 'psn', expect.any(Error))
  })
})

describe('steamStoreYear', () => {
  test('asks only for the release date, in English, and reads its year', async () => {
    store.mockResolvedValue(answer(620, '18 Apr, 2011'))
    expect(await steamStoreYear(620)).toBe(2011)
    expect(store).toHaveBeenCalledWith(620, 'english', 'release_date')
  })

  test('"Coming soon", no date and a delisted app are unknown, not an error', async () => {
    store.mockResolvedValueOnce(answer(1, 'Coming soon'))
    store.mockResolvedValueOnce(answer(2, undefined))
    store.mockResolvedValueOnce({ 3: { success: false } })
    expect(await steamStoreYear(1)).toBeNull()
    expect(await steamStoreYear(2)).toBeNull()
    expect(await steamStoreYear(3)).toBeNull()
  })

  test('an answer without the app is an error, so nothing is kept', async () => {
    store.mockResolvedValue({})
    await expect(steamStoreYear(9)).rejects.toThrow()
  })
})

describe('the bounded Steam step', () => {
  const far = Date.now() + 60_000

  test('asks the database for at most the bound, finished games first, and unknown ones only after 90 days', async () => {
    pending.mockResolvedValue([])
    await recordSteamReleases(7, far)
    const [sql, params] = pending.mock.calls[0]
    expect(params).toEqual([7, STEAM_LOOKUPS_PER_PASS, UNKNOWN_RECHECK_DAYS])
    expect(UNKNOWN_RECHECK_DAYS).toBe(90)
    expect(sql).toContain('r.game_id IS NULL')
    expect(sql).toContain('r.year IS NULL AND r.checked_at < now()')
    expect(sql).toContain('ORDER BY g.completed DESC')
    expect(store).not.toHaveBeenCalled()
  })

  test('keeps what the store said, unknown included', async () => {
    pending.mockResolvedValue([{ game_id: '620' }, { game_id: '10' }])
    store.mockResolvedValueOnce(answer(620, '18 Apr, 2011')).mockResolvedValueOnce(answer(10, 'Coming soon'))
    expect(await recordSteamReleases(7, far)).toBe(2)
    expect(insert.mock.calls[0][1]).toEqual(['steam', [620, 10], [2011, null]])
  })

  test('a failure leaves no row, so the next pass asks again; the others are kept', async () => {
    pending.mockResolvedValue([{ game_id: '1' }, { game_id: '2' }])
    store.mockRejectedValueOnce(Object.assign(new Error('500'), { status: 500 })).mockResolvedValueOnce(answer(2, '2014'))
    await recordSteamReleases(7, far)
    expect(insert.mock.calls[0][1]).toEqual(['steam', [2], [2014]])
  })

  test('a 429 ends the step', async () => {
    pending.mockResolvedValue([{ game_id: '1' }, { game_id: '2' }, { game_id: '3' }])
    store.mockRejectedValue(Object.assign(new Error('429'), { status: 429 }))
    await recordSteamReleases(7, far)
    expect(store).toHaveBeenCalledTimes(1)
    expect(insert).not.toHaveBeenCalled()
  })

  test('out of time it asks nothing, and a database error never reaches the pass', async () => {
    pending.mockResolvedValue([{ game_id: '1' }])
    expect(await recordSteamReleases(7, Date.now() - 1)).toBe(0)
    pending.mockRejectedValue(new Error('no table'))
    await expect(recordSteamReleases(7, far)).resolves.toBe(0)
  })
})
