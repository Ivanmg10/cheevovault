jest.mock('@/lib/authOptions', () => ({ authOptions: {} }))
jest.mock('@/lib/wrapStore', () => ({ readWrapSnapshot: jest.fn() }))
jest.mock('@/lib/wrapShareAssets', () => ({
  ...jest.requireActual('@/lib/wrapShareAssets'),
  loadFonts: jest.fn().mockResolvedValue([]),
  loadArt: jest.fn().mockResolvedValue(new Map()),
}))
jest.mock('next-auth', () => ({ getServerSession: jest.fn() }))
jest.mock('next/og', () => ({ ImageResponse: jest.fn() }))

import { ImageResponse } from 'next/og'
import { getServerSession } from 'next-auth'
import { loadArt, loadFonts } from '@/lib/wrapShareAssets'
import { readWrapSnapshot } from '@/lib/wrapStore'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { GET } from './route'

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47]).buffer
const ask = (query = '', year = '2026') => GET({ url: `http://localhost/api/wrap/${year}/image${query}` } as Request, { params: Promise.resolve({ year }) })
const bodyOf = (res: unknown) => (res as { data: unknown }).data
const drawn = () => (ImageResponse as unknown as jest.Mock).mock.calls[0]

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(getServerSession as jest.Mock).mockResolvedValue({ user: { id: 7, name: 'ivanxmarine' } })
  ;(readWrapSnapshot as jest.Mock).mockResolvedValue({ data: wrapSnapshot(), storySeenAt: null })
  ;(ImageResponse as unknown as jest.Mock).mockImplementation(() => ({ arrayBuffer: async () => PNG }))
})

test('draws the player\'s own image: a 1080 x 1920 PNG, private and short-lived', async () => {
  const res = await ask('?picks=achievements,game&tz=Europe/Madrid&lang=es')
  expect(res.status).toBe(200)
  expect((res as unknown as { body: unknown }).body).toBe(PNG)
  expect(res.headers.get('Content-Type')).toBe('image/png')
  expect(res.headers.get('Cache-Control')).toBe('private, max-age=300')
  expect(drawn()[1]).toMatchObject({ width: 1080, height: 1920 })
  expect(readWrapSnapshot).toHaveBeenCalledWith(7, 2026)
})

test('the content follows the picks, the language and the session\'s own name', async () => {
  await ask('?picks=achievements,name&lang=es')
  const content = drawn()[0].props.content
  expect(content.blocks.map((b: { pick: string }) => b.pick)).toEqual(['achievements'])
  expect(content.who).toBe('ivanxmarine')
  expect(content.kicker).toBe('Mi 2026 en CheevoVault')
})

test('without the name pick the username is not on the image', async () => {
  await ask('?picks=achievements')
  expect(drawn()[0].props.content.who).not.toBe('ivanxmarine')
  expect(JSON.stringify(drawn()[0].props.content)).not.toContain('ivanxmarine')
})

test('picks come from a closed list: unknown values are dropped, none left means the defaults', async () => {
  await ask('?picks=streak,<script>,id')
  expect(drawn()[0].props.content.blocks.map((b: { pick: string }) => b.pick)).toEqual(['streak'])
  jest.clearAllMocks()
  ;(ImageResponse as unknown as jest.Mock).mockImplementation(() => ({ arrayBuffer: async () => PNG }))
  await ask('?picks=nope,ids')
  expect(drawn()[0].props.content.blocks.map((b: { pick: string }) => b.pick)).toEqual(['achievements', 'game', 'finished', 'streak'])
})

test('an unknown language is English', async () => {
  await ask('?picks=achievements&lang=xx')
  expect(drawn()[0].props.content.kicker).toBe('My 2026 in CheevoVault')
})

test('the days are counted in the zone the browser sent: two unlocks around midnight UTC are two days in UTC and one in Madrid winter time', async () => {
  const at = (iso: string) => Date.parse(iso) / 1000
  const unlocks = [[at('2026-03-01T23:30:00Z'), 'ra', 1, 'a'], [at('2026-03-02T00:30:00Z'), 'ra', 1, 'b']]
  ;(readWrapSnapshot as jest.Mock).mockResolvedValue({ data: wrapSnapshot({ unlocks: unlocks as never }), storySeenAt: null })
  await ask('?picks=streak&tz=UTC')
  expect(drawn()[0].props.content.blocks.map((b: { pick: string }) => b.pick)).toEqual(['streak'])
  jest.clearAllMocks()
  ;(ImageResponse as unknown as jest.Mock).mockImplementation(() => ({ arrayBuffer: async () => PNG }))
  await ask('?picks=streak&tz=Etc/GMT-1')
  expect(drawn()[0].props.content.blocks).toEqual([])
})

test('a time zone that is none is a 400 and reads nothing', async () => {
  for (const tz of ['Mars/Olympus', '../etc', 'x'.repeat(80)]) {
    const res = await ask(`?tz=${encodeURIComponent(tz)}`)
    expect(res.status).toBe(400)
    expect(bodyOf(res)).toEqual({ error: 'invalid-tz', retryable: false })
  }
  expect(readWrapSnapshot).not.toHaveBeenCalled()
})

test('refuses a visitor without a session', async () => {
  ;(getServerSession as jest.Mock).mockResolvedValue(null)
  const res = await ask()
  expect(res.status).toBe(401)
  expect(readWrapSnapshot).not.toHaveBeenCalled()
})

test('says "not ready" when there is no snapshot', async () => {
  ;(readWrapSnapshot as jest.Mock).mockResolvedValue(null)
  const res = await ask('?picks=achievements')
  expect(res.status).toBe(404)
  expect(bodyOf(res)).toEqual({ error: 'wrap-not-ready', retryable: false })
  expect(ImageResponse).not.toHaveBeenCalled()
})

test.each(['abc', '1999', '2040'])('a year that is none (%s) is a 400', async (year) => {
  const res = await ask('', year)
  expect(res.status).toBe(400)
  expect(bodyOf(res)).toEqual({ error: 'invalid-year', retryable: false })
})

test('reads only the session\'s own row, whatever the address names', async () => {
  await ask('?user=9&userId=9&picks=achievements')
  expect((readWrapSnapshot as jest.Mock).mock.calls).toEqual([[7, 2026]])
})

test('fonts and covers that fail to load do not fail the image', async () => {
  ;(loadFonts as jest.Mock).mockResolvedValue([])
  ;(loadArt as jest.Mock).mockResolvedValue(new Map())
  const res = await ask('?picks=game,finished')
  expect(res.status).toBe(200)
})

test('a failure while drawing is a 500 that can be retried, never a broken image', async () => {
  ;(ImageResponse as unknown as jest.Mock).mockImplementation(() => ({ arrayBuffer: async () => Promise.reject(new Error('satori')) }))
  const res = await ask('?picks=achievements')
  expect(res.status).toBe(500)
  expect(bodyOf(res)).toEqual({ error: 'upstream', retryable: true })
})

test('a database failure is a 500 that can be retried', async () => {
  ;(readWrapSnapshot as jest.Mock).mockRejectedValue(new Error('db'))
  const res = await ask()
  expect(res.status).toBe(500)
  expect(bodyOf(res)).toEqual({ error: 'upstream', retryable: true })
})
