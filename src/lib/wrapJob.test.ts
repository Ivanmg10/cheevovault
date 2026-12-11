jest.mock('@/lib/wrapBuild', () => ({ buildWrap: jest.fn() }))
jest.mock('@/lib/wrapStore', () => ({ nextWrapPlayer: jest.fn(), saveWrapSnapshot: jest.fn(), writeComparisons: jest.fn() }))

import { buildWrap } from '@/lib/wrapBuild'
import { nextWrapPlayer, saveWrapSnapshot, writeComparisons } from '@/lib/wrapStore'
import { buildAndSave, runWrapPass } from './wrapJob'

const FAR = Date.now() + 10 * 60 * 1000

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(buildWrap as jest.Mock).mockResolvedValue({ year: 2026 })
  ;(saveWrapSnapshot as jest.Mock).mockResolvedValue(true)
  ;(writeComparisons as jest.Mock).mockResolvedValue(12)
})

test('builds each waiting player once, then the comparisons', async () => {
  const asked: number[][] = []
  const queue = [1, 2, null]
  ;(nextWrapPlayer as jest.Mock).mockImplementation(async (_y: number, _p: number, tried: number[]) => {
    asked.push([...tried])
    return queue.shift()
  })
  const run = await runWrapPass(2026, 1, FAR)
  expect(run).toEqual({ year: 2026, pass: 1, built: 2, skipped: 0, remaining: false, compared: 12 })
  expect(asked).toEqual([[], [1], [1, 2]])
  expect(writeComparisons).toHaveBeenCalledWith(2026)
})

test('a player who fails is logged and skipped, and the rest go on', async () => {
  ;(nextWrapPlayer as jest.Mock).mockResolvedValueOnce(1).mockResolvedValueOnce(2).mockResolvedValueOnce(null)
  ;(buildWrap as jest.Mock).mockRejectedValueOnce(new Error('all down')).mockResolvedValueOnce({ year: 2026 })
  const run = await runWrapPass(2026, 2, FAR)
  expect(run).toMatchObject({ built: 1, skipped: 1, compared: 12 })
  expect(console.error).toHaveBeenCalled()
})

test('nothing to keep (nothing linked, or already seen) counts as skipped', async () => {
  ;(nextWrapPlayer as jest.Mock).mockResolvedValueOnce(1).mockResolvedValueOnce(null)
  ;(buildWrap as jest.Mock).mockResolvedValue(null)
  expect(await runWrapPass(2026, 1, FAR)).toMatchObject({ built: 0, skipped: 1 })
  expect(await buildAndSave(1, 2026, 1)).toBe(false)
  expect(saveWrapSnapshot).not.toHaveBeenCalled()
})

test('stops for time with players still waiting, and then does not compare', async () => {
  ;(nextWrapPlayer as jest.Mock).mockResolvedValue(5)
  const run = await runWrapPass(2026, 1, Date.now() + 1000)
  expect(run).toMatchObject({ built: 0, remaining: true, compared: null })
  expect(buildWrap).not.toHaveBeenCalled()
  expect(writeComparisons).not.toHaveBeenCalled()
})
