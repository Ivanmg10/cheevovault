import { act, renderHook } from '@testing-library/react'
import { useWrapBuild } from './useWrapBuild'

const reply = (status: number, body: unknown) => ({ ok: status < 400, status, json: () => Promise.resolve(body) })

beforeEach(() => {
  global.fetch = jest.fn()
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

test('posts the build for the year and says it was kept', async () => {
  ;(fetch as jest.Mock).mockResolvedValue(reply(200, { saved: true }))
  const { result } = renderHook(() => useWrapBuild(2026))
  let ok = false
  await act(async () => {
    ok = await result.current.build()
  })
  expect(ok).toBe(true)
  expect(fetch).toHaveBeenCalledWith('/api/wrap/2026/build', { method: 'POST' })
  expect(result.current).toMatchObject({ building: false, error: null })
})

test('is building while the request runs', async () => {
  let finish: (v: unknown) => void = () => {}
  ;(fetch as jest.Mock).mockReturnValue(new Promise((r) => (finish = r)))
  const { result } = renderHook(() => useWrapBuild(2026))
  let pending: Promise<boolean> = Promise.resolve(false)
  act(() => {
    pending = result.current.build()
  })
  expect(result.current.building).toBe(true)
  await act(async () => {
    finish(reply(200, {}))
    await pending
  })
  expect(result.current.building).toBe(false)
})

test('a refusal keeps the route\'s code for the page to put into words, and asking again clears it', async () => {
  ;(fetch as jest.Mock).mockResolvedValue(reply(429, { error: 'too-many' }))
  const { result } = renderHook(() => useWrapBuild(2026))
  await act(async () => {
    expect(await result.current.build()).toBe(false)
  })
  expect(result.current.error).toBe('too-many')
  ;(fetch as jest.Mock).mockResolvedValue(reply(200, {}))
  await act(async () => {
    await result.current.build()
  })
  expect(result.current.error).toBeNull()
})

test('an answer with no code, or a network failure, is the generic failure', async () => {
  ;(fetch as jest.Mock).mockResolvedValue({ ok: false, status: 500, json: () => Promise.reject(new Error('not json')) })
  const { result } = renderHook(() => useWrapBuild(2026))
  await act(async () => {
    await result.current.build()
  })
  expect(result.current.error).toBe('failed')
  ;(fetch as jest.Mock).mockRejectedValue(new Error('offline'))
  await act(async () => {
    expect(await result.current.build()).toBe(false)
  })
  expect(result.current.error).toBe('failed')
  expect(console.error).toHaveBeenCalled()
})
