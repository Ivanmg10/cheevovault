import { displayStack, fontStack, imageSize, loadArt, loadFonts, parseFaces } from './wrapShareAssets'

const png = (width: number, height: number) => {
  const bytes = new Uint8Array(33)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52])
  new DataView(bytes.buffer).setUint32(16, width)
  new DataView(bytes.buffer).setUint32(20, height)
  return bytes
}
const jpeg = (width: number, height: number) =>
  // SOI, an APP0 segment of 16 bytes, then SOF0 with the height and the width.
  Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, ...new Array(14).fill(0), 0xff, 0xc0, 0, 17, 8, height >> 8, height & 255, width >> 8, width & 255, 3, 0, 0, 0, 0])
const gif = (width: number, height: number) => Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, width & 255, width >> 8, height & 255, height >> 8, 0, 0])
const webp = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])

describe('imageSize', () => {
  test('reads a PNG, a JPEG and a GIF from their first bytes', () => {
    expect(imageSize(png(300, 450))).toEqual({ width: 300, height: 450 })
    expect(imageSize(jpeg(600, 900))).toEqual({ width: 600, height: 900 })
    expect(imageSize(gif(96, 96))).toEqual({ width: 96, height: 96 })
  })

  test('refuses what the renderer cannot draw, or what is not an image', () => {
    expect(imageSize(webp)).toBeNull()
    expect(imageSize(Uint8Array.from(Buffer.from('<html>not an image at all</html>')))).toBeNull()
    expect(imageSize(new Uint8Array(0))).toBeNull()
  })
})

const reply = (bytes: Uint8Array | null, init: { ok?: boolean; length?: number } = {}) => ({
  ok: init.ok ?? true,
  headers: { get: (name: string) => (name === 'content-length' && init.length !== undefined ? String(init.length) : null) },
  arrayBuffer: async () => (bytes ?? new Uint8Array(0)).buffer.slice(0),
  text: async () => '',
})

const fetchMock = jest.fn()
beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock as unknown as typeof fetch
  jest.spyOn(console, 'error').mockImplementation(() => {})
})

describe('loadArt', () => {
  const RA = 'https://media.retroachievements.org/Images/085573.png'

  test('turns a picture into a data URI with its real size', async () => {
    fetchMock.mockResolvedValue(reply(png(96, 128)))
    const arts = await loadArt([{ key: 'ra:1', sources: [RA] }])
    expect(arts.get('ra:1')).toMatchObject({ width: 96, height: 128 })
    expect(arts.get('ra:1')?.src).toMatch(/^data:image\/png;base64,/)
  })

  test('takes the next source when one fails, and leaves the art out when all do', async () => {
    fetchMock.mockResolvedValueOnce(reply(null, { ok: false })).mockResolvedValueOnce(reply(jpeg(300, 450)))
    const arts = await loadArt([
      { key: 'steam:1', sources: ['https://cdn.akamai.steamstatic.com/steam/apps/1/library_600x900.jpg', 'https://cdn.akamai.steamstatic.com/steam/apps/1/header.jpg'] },
      { key: 'ra:2', sources: [] },
    ])
    expect(arts.get('steam:1')?.src).toMatch(/^data:image\/jpeg;base64,/)
    expect(arts.has('ra:2')).toBe(false)
  })

  test('a network failure or a timeout is a missing picture, never an error', async () => {
    fetchMock.mockRejectedValue(new Error('timeout'))
    await expect(loadArt([{ key: 'ra:1', sources: [RA] }])).resolves.toEqual(new Map())
  })

  test('never fetches a host that is not a platform art host, or this site\'s own paths', async () => {
    const arts = await loadArt([{ key: 'x', sources: ['https://evil.example/a.png', 'http://media.retroachievements.org/a.png', '/api/steam/icon?appid=1', 'https://cheevovault.com/a.png'] }])
    expect(arts.size).toBe(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('refuses a WebP, an empty body and one over the size cap', async () => {
    fetchMock.mockResolvedValueOnce(reply(webp)).mockResolvedValueOnce(reply(new Uint8Array(0))).mockResolvedValueOnce(reply(png(10, 10), { length: 5 * 1024 * 1024 }))
    const arts = await loadArt([{ key: 'a', sources: [RA] }, { key: 'b', sources: [RA] }, { key: 'c', sources: [RA] }])
    expect(arts.size).toBe(0)
  })

  test('does not follow a redirect off the allowed hosts', async () => {
    fetchMock.mockResolvedValue(reply(png(10, 10)))
    await loadArt([{ key: 'a', sources: [RA] }])
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: 'error' })
  })
})

describe('fonts', () => {
  const CSS = `
    @font-face { font-family: 'Barlow Condensed'; font-style: italic; font-weight: 800; font-display: swap; src: url(https://fonts.gstatic.com/s/barlowcondensed/v13/a.ttf) format('truetype'); }
    @font-face { font-family: 'Barlow'; font-style: normal; font-weight: 400; src: url(https://fonts.gstatic.com/s/barlow/v13/b.ttf) format('truetype'); }
    @font-face { font-family: 'Evil'; font-weight: 400; src: url(https://evil.example/c.ttf) format('truetype'); }`

  test('parses the faces a stylesheet declares', () => {
    expect(parseFaces(CSS)).toEqual([
      { family: 'Barlow Condensed', style: 'italic', weight: 800, url: 'https://fonts.gstatic.com/s/barlowcondensed/v13/a.ttf' },
      { family: 'Barlow', style: 'normal', weight: 400, url: 'https://fonts.gstatic.com/s/barlow/v13/b.ttf' },
      { family: 'Evil', style: 'normal', weight: 400, url: 'https://evil.example/c.ttf' },
    ])
  })

  test('loads the faces from Google only, and keeps them for the next image', async () => {
    fetchMock.mockImplementation(async (url: string) => (String(url).includes('css2') ? { ...reply(null), text: async () => CSS } : reply(new Uint8Array([1, 2, 3]))))
    const fonts = await loadFonts('en', 'abc')
    expect(fonts.map((f) => [f.name, f.weight, f.style])).toEqual([['Barlow Condensed', 800, 'italic'], ['Barlow', 400, 'normal']])
    const calls = fetchMock.mock.calls.length
    await loadFonts('en', 'abc')
    expect(fetchMock.mock.calls.length).toBe(calls)
  })

  test('adds a face cut to the text for a language Barlow lacks', async () => {
    fetchMock.mockImplementation(async (url: string) => (String(url).includes('css2') ? { ...reply(null), text: async () => CSS } : reply(new Uint8Array([1]))))
    await loadFonts('ja', 'あ')
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('Noto+Sans+JP') && String(url).includes('text=%E3%81%82'))).toBe(true)
  })

  test('a font that cannot be had is no failure: the image is drawn with the default', async () => {
    jest.resetModules()
    const fresh = await import('./wrapShareAssets')
    fetchMock.mockRejectedValue(new Error('offline'))
    await expect(fresh.loadFonts('ru', 'я')).resolves.toEqual([])
  })
})

test('the font stacks name the language\'s own face after Barlow', () => {
  expect(fontStack('en')).toBe('Barlow, sans-serif')
  expect(fontStack('ru')).toBe('Barlow, Noto Sans, sans-serif')
  expect(displayStack('ja')).toBe('Barlow Condensed, Barlow, Noto Sans JP, sans-serif')
})
