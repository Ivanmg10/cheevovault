jest.mock('@/lib/db', () => ({ __esModule: true, default: { query: jest.fn() } }))
jest.mock('@/lib/queryRows', () => ({ queryRows: jest.fn() }))

import pool from '@/lib/db'
import { queryRows } from '@/lib/queryRows'
import { BANNER_COVERS, BANNER_MIN_UNLOCKS, markWrapStorySeen, nextWrapPlayer, readWrapSnapshot, readWrapStatus, saveWrapSnapshot, writeComparisons } from './wrapStore'
import { WRAP_VERSION, type WrapSnapshot } from '@/types/wrap'

const query = pool.query as jest.Mock
const rows = queryRows as jest.Mock

beforeEach(() => {
  jest.clearAllMocks()
  query.mockResolvedValue({ rowCount: 1, rows: [] })
})

test('a snapshot is written for its player and year, and one the player has seen is never replaced', async () => {
  expect(await saveWrapSnapshot(4, { year: 2026, pass: 1 } as WrapSnapshot)).toBe(true)
  const [sql, params] = query.mock.calls[0]
  expect(sql).toContain('ON CONFLICT (user_id, year) DO UPDATE')
  expect(sql).toContain("WHERE (wrap_snapshots.story_seen_at IS NULL OR (wrap_snapshots.data->>'pass')::int = 0)")
  expect(params).toEqual([4, 2026, JSON.stringify({ year: 2026, pass: 1 })])
  query.mockResolvedValue({ rowCount: 0, rows: [] })
  expect(await saveWrapSnapshot(4, { year: 2026, pass: 2 } as WrapSnapshot)).toBe(false)
})

test('a real snapshot over a preview resets the seen mark, so the real story shows once', async () => {
  await saveWrapSnapshot(4, { year: 2026, pass: 1 } as WrapSnapshot)
  expect(query.mock.calls[0][0]).toContain("story_seen_at = CASE WHEN (wrap_snapshots.data->>'pass')::int = 0 THEN NULL ELSE wrap_snapshots.story_seen_at END")
})

test('a preview replaces only another preview, never a real snapshot (seen or not)', async () => {
  expect(await saveWrapSnapshot(4, { year: 2026, pass: 0 } as WrapSnapshot)).toBe(true)
  const sql = query.mock.calls[0][0]
  expect(sql).toContain("WHERE (wrap_snapshots.data->>'pass')::int = 0")
  expect(sql).not.toContain('story_seen_at IS NULL OR')
  query.mockResolvedValue({ rowCount: 0, rows: [] })
  expect(await saveWrapSnapshot(4, { year: 2026, pass: 0 } as WrapSnapshot)).toBe(false)
})

test('the next player is one with a platform linked and no current snapshot for the pass, skipping those already tried', async () => {
  rows.mockResolvedValueOnce([{ id: 9 }]).mockResolvedValueOnce([])
  expect(await nextWrapPlayer(2026, 2, [3, 4])).toBe(9)
  const [sql, params] = rows.mock.calls[0]
  expect(sql).toContain('u.xboxxuid IS NOT NULL AND u.admin')
  expect(sql).toContain('w.story_seen_at IS NOT NULL OR')
  // A preview (pass 0) is never current, seen or not: both real passes rebuild it.
  expect(sql).toContain("(w.data->>'pass')::int >= 1")
  expect(params).toEqual([2026, WRAP_VERSION, 2, [3, 4]])
  expect(await nextWrapPlayer(2026, 2, [])).toBeNull()
})

test('the comparisons are written into each current snapshot, in chunks', async () => {
  const everyone = Array.from({ length: 20 }, (_, i) => ({ user_id: i + 1, figures: { achievements: i + 1, completed: 0, streak: 0, points: 0 } }))
  rows.mockResolvedValueOnce(everyone)
  expect(await writeComparisons(2026)).toBe(20)
  expect(query).toHaveBeenCalledTimes(1)
  const [sql, params] = query.mock.calls[0]
  expect(sql).toContain("jsonb_set(w.data, '{comparisons}'")
  const sent = JSON.parse(params[1])
  expect(sent).toHaveLength(20)
  expect(sent[19].comparisons.achievements).toEqual({ value: 20, percent: 95, players: 20 })
  expect(sent[0].comparisons.completed).toBeUndefined()
})

test('with fewer than twenty players every comparison stays empty', async () => {
  rows.mockResolvedValueOnce([{ user_id: 1, figures: { achievements: 5, completed: 1, streak: 2, points: 3 } }])
  await writeComparisons(2026)
  expect(JSON.parse(query.mock.calls[0][1][1])).toEqual([{ user_id: 1, comparisons: {} }])
})

test('a year with no snapshots writes nothing', async () => {
  rows.mockResolvedValueOnce([])
  expect(await writeComparisons(2026)).toBe(0)
  expect(query).not.toHaveBeenCalled()
})

test('a player reads only their own row, with when the story was seen; none, or an older shape, is not ready', async () => {
  rows.mockResolvedValueOnce([{ data: { version: WRAP_VERSION, year: 2026 }, story_seen_at: '2026-12-25T10:00:00.000Z' }])
  expect(await readWrapSnapshot(4, 2026)).toEqual({ data: { version: WRAP_VERSION, year: 2026 }, storySeenAt: '2026-12-25T10:00:00.000Z' })
  expect(rows.mock.calls[0][0]).toContain('WHERE user_id = $1 AND year = $2')
  expect(rows.mock.calls[0][1]).toEqual([4, 2026])
  rows.mockResolvedValueOnce([{ data: { version: WRAP_VERSION, year: 2026 }, story_seen_at: null }])
  expect((await readWrapSnapshot(4, 2026))?.storySeenAt).toBeNull()
  rows.mockResolvedValueOnce([{ data: { version: WRAP_VERSION - 1, year: 2026 }, story_seen_at: null }])
  expect(await readWrapSnapshot(4, 2026)).toBeNull()
  rows.mockResolvedValueOnce([])
  expect(await readWrapSnapshot(4, 2026)).toBeNull()
})

test('the story is marked seen only while it is unmarked, for the player\'s own row', async () => {
  expect(await markWrapStorySeen(4, 2026)).toBe('marked')
  expect(query.mock.calls[0][0]).toContain('SET story_seen_at = now()')
  expect(query.mock.calls[0][0]).toContain('story_seen_at IS NULL')
  expect(query.mock.calls[0][1]).toEqual([4, 2026])
})

test('a story already seen is left as it was, and a wrap that was never built has nothing to mark', async () => {
  query.mockResolvedValueOnce({ rowCount: 0, rows: [] })
  rows.mockResolvedValueOnce([{ one: 1 }])
  expect(await markWrapStorySeen(4, 2026)).toBe('already')
  query.mockResolvedValueOnce({ rowCount: 0, rows: [] })
  rows.mockResolvedValueOnce([])
  expect(await markWrapStorySeen(4, 2026)).toBe('none')
})

test('the way in\'s status reads the counts and a random handful of covers in SQL (25 unlocks or more, or finished), for the player\'s own row and the current shape only', async () => {
  const covers = [{ source: 'ra', id: 1, console: 'SNES', art: '/a.png' }]
  rows.mockResolvedValue([{ story_seen_at: null, achievements: 2102, games: 64, finished: 11, covers }])
  expect(await readWrapStatus(4, 2026)).toEqual({ seen: false, figures: { achievements: 2102, games: 64, finished: 11, covers } })
  const [sql, params] = rows.mock.calls[0]
  expect(params).toEqual([4, 2026, WRAP_VERSION, BANNER_MIN_UNLOCKS, BANNER_COVERS])
  expect(sql).toContain("(g->>'unlocks')::int >= $4")
  expect(sql).toContain("w.data->'completed'")
  expect(sql).toContain('ORDER BY random() LIMIT $5')
  // The five with the most unlocks only when nothing qualifies.
  expect(sql).toContain("jsonb_array_length(w.data->'unlocks')")
  expect(sql).toContain('LIMIT 5')
  expect(sql).not.toMatch(/SELECT\s+(w\.)?data\b/)
})

test('the status says seen when the story was, and none (or an older shape) is not ready', async () => {
  rows.mockResolvedValue([{ story_seen_at: '2026-12-25T10:00:00Z', achievements: 1, games: null, finished: 0, covers: [] }])
  expect(await readWrapStatus(4, 2026)).toEqual({ seen: true, figures: { achievements: 1, games: 0, finished: 0, covers: [] } })
  rows.mockResolvedValue([])
  expect(await readWrapStatus(4, 2026)).toBeNull()
})
