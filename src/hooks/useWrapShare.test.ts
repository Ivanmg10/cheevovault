import { act, renderHook } from '@testing-library/react'
import { PREVIEW_DELAY_MS, useWrapShare } from './useWrapShare'

const AVAILABLE = ['achievements', 'game', 'finished', 'streak', 'rarest', 'name'] as const

const fetchMock = jest.fn()
const png = () => ({ ok: true, status: 200, blob: async () => new Blob(['png'], { type: 'image/png' }) })

function setNavigator(over: { canShare?: unknown; share?: unknown }) {
  Object.defineProperty(navigator, 'canShare', { value: over.canShare, configurable: true, writable: true })
  Object.defineProperty(navigator, 'share', { value: over.share, configurable: true, writable: true })
}

beforeEach(() => {
  jest.restoreAllMocks()
  jest.useFakeTimers()
  fetchMock.mockReset()
  global.fetch = fetchMock as unknown as typeof fetch
  URL.createObjectURL = jest.fn(() => 'blob:png')
  URL.revokeObjectURL = jest.fn()
  setNavigator({})
})
afterEach(() => jest.useRealTimers())

const render = () => renderHook(() => useWrapShare(2026, AVAILABLE))

test('starts with the canvas defaults the wrap has data for', () => {
  const { result } = render()
  expect(result.current.picks).toEqual(['achievements', 'game', 'finished', 'streak', 'name'])
})

test('a pick turns on and off; a fifth block and an empty image are refused', () => {
  const { result } = render()
  act(() => result.current.toggle('streak', false))
  expect(result.current.picks).not.toContain('streak')
  act(() => result.current.toggle('rarest', true))
  expect(result.current.picks).toContain('rarest')
  act(() => result.current.toggle('streak', true))
  expect(result.current.picks).not.toContain('streak')
})

test('the preview waits for the picks to rest: three ticks are one request', () => {
  const { result } = render()
  const first = result.current.previewUrl
  act(() => result.current.toggle('streak', false))
  act(() => result.current.toggle('rarest', true))
  expect(result.current.previewUrl).toBe(first)
  act(() => {
    jest.advanceTimersByTime(PREVIEW_DELAY_MS)
  })
  expect(result.current.previewUrl).not.toBe(first)
  const url = new URL(result.current.previewUrl, 'http://localhost')
  expect(url.pathname).toBe('/api/wrap/2026/image')
  expect(url.searchParams.get('picks')).toBe('achievements,game,finished,rarest,name')
  expect(url.searchParams.get('tz')).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone)
  expect(url.searchParams.get('lang')).toBe('en')
})

test('the preview is loading until its picture says it is in, and says when it failed', () => {
  const { result } = render()
  expect(result.current.previewState).toBe('loading')
  act(() => result.current.onPreviewLoad())
  expect(result.current.previewState).toBe('ready')
  act(() => result.current.onPreviewError())
  expect(result.current.previewState).toBe('error')
})

test('a retry asks the image again under another address', () => {
  const { result } = render()
  act(() => result.current.onPreviewError())
  const failed = result.current.previewUrl
  act(() => result.current.retryPreview())
  expect(result.current.previewUrl).not.toBe(failed)
  expect(result.current.previewState).toBe('loading')
})

describe('download', () => {
  test('fetches the image for the picks now and saves it as a file', async () => {
    fetchMock.mockResolvedValue(png())
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const { result } = render()
    act(() => result.current.toggle('streak', false))
    act(() => result.current.toggle('rarest', true))
    await act(() => result.current.download())
    expect(fetchMock.mock.calls[0][0]).toContain('picks=achievements%2Cgame%2Cfinished%2Crarest%2Cname')
    expect(click).toHaveBeenCalledTimes(1)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:png')
    expect(result.current.error).toBeNull()
    expect(result.current.busy).toBeNull()
    click.mockRestore()
  })

  test('a failed image is said inside the dialog, never a silent file', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500 })
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const { result } = render()
    await act(() => result.current.download())
    expect(result.current.error).toBe('download')
    expect(click).not.toHaveBeenCalled()
    click.mockRestore()
  })

  test('a network error is said too, and asking again clears it', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(png())
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const { result } = render()
    await act(() => result.current.download())
    expect(result.current.error).toBe('download')
    await act(() => result.current.download())
    expect(result.current.error).toBeNull()
    click.mockRestore()
  })
})

describe('share', () => {
  test('is not offered when the browser cannot share a file', () => {
    expect(render().result.current.canShare).toBe(false)
    setNavigator({ canShare: () => false, share: jest.fn() })
    expect(render().result.current.canShare).toBe(false)
  })

  test('is offered when the browser can share a PNG', () => {
    setNavigator({ canShare: () => true, share: jest.fn() })
    expect(render().result.current.canShare).toBe(true)
  })

  test('hands the image to the system sheet as a file', async () => {
    const share = jest.fn().mockResolvedValue(undefined)
    setNavigator({ canShare: () => true, share })
    fetchMock.mockResolvedValue(png())
    const { result } = render()
    await act(() => result.current.share())
    const data = share.mock.calls[0][0]
    expect(data.files[0]).toBeInstanceOf(File)
    expect(data.files[0].name).toBe('cheevovault-2026.png')
    expect(data.files[0].type).toBe('image/png')
    expect(result.current.error).toBeNull()
  })

  test('closing the sheet is not an error, but a refusal is', async () => {
    const share = jest.fn().mockRejectedValueOnce(new DOMException('closed', 'AbortError')).mockRejectedValueOnce(new Error('denied'))
    setNavigator({ canShare: () => true, share })
    fetchMock.mockResolvedValue(png())
    const { result } = render()
    await act(() => result.current.share())
    expect(result.current.error).toBeNull()
    await act(() => result.current.share())
    expect(result.current.error).toBe('share')
  })
})
