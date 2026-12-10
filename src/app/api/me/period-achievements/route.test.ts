jest.mock('@/lib/apiAuth', () => ({
  requireRaSession: jest.fn(),
  requireSteamSession: jest.fn(),
  requirePsnSession: jest.fn(),
}))
jest.mock('@/lib/periodAchievements', () => ({ loadRaPeriod: jest.fn(), loadSteamPeriod: jest.fn(), loadPsnPeriod: jest.fn() }))
jest.mock('@/lib/psnClient', () => {
  const { NextResponse } = jest.requireActual('next/server')
  const { PsnSyncing } = jest.requireActual('@/lib/psnErrors')
  return {
    PsnSyncing,
    psnLanguage: (l: string | null) => (l === 'es' ? 'es-ES' : 'en-US'),
    psnFailure: (err: unknown) => (err instanceof PsnSyncing ? NextResponse.json({ status: 'syncing' }, { status: 202 }) : NextResponse.json({ error: 'failed' }, { status: 502 })),
  }
})

import { NextRequest } from 'next/server'
import { GET } from './route'
import { requirePsnSession, requireRaSession, requireSteamSession } from '@/lib/apiAuth'
import { loadPsnPeriod, loadRaPeriod, loadSteamPeriod } from '@/lib/periodAchievements'
import { PsnSyncing } from '@/lib/psnErrors'

const bodyOf = (res: unknown) => (res as { data: unknown }).data
const call = (qs: string) => GET(new NextRequest(`http://localhost/api/me/period-achievements?${qs}`))
const item = { Date: '2026-11-02 10:00:00', Title: 'x' }

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  ;(requireRaSession as jest.Mock).mockResolvedValue({ ok: true, session: { id: '7', rausername: 'ivan', raid: 'key' } })
  ;(requireSteamSession as jest.Mock).mockResolvedValue({ ok: true, session: { id: '7', steamid: '765', apiKey: 'k' } })
  ;(requirePsnSession as jest.Mock).mockResolvedValue({ ok: true, session: { id: '7', psnaccountid: 'acc' } })
  ;(loadRaPeriod as jest.Mock).mockResolvedValue([item])
  ;(loadSteamPeriod as jest.Mock).mockResolvedValue([item])
  ;(loadPsnPeriod as jest.Mock).mockResolvedValue([item])
})

test('xbox and a bogus source are unsupported, and nothing is read', async () => {
  for (const source of ['xbox', 'nope']) {
    const res = await call(`source=${source}&kind=day&start=2026-11-02`)
    expect(res.status).toBe(400)
    expect(bodyOf(res)).toEqual({ error: 'unsupported', retryable: false })
  }
  expect(requireRaSession).not.toHaveBeenCalled()
})

test('a bad kind, a week not on a Monday or a bad date is a bad-period', async () => {
  for (const qs of ['kind=year&start=2026-11-02', 'kind=week&start=2026-11-03', 'kind=day&start=2026-13-01', 'kind=day']) {
    const res = await call(`source=ra&${qs}`)
    expect(res.status).toBe(400)
    expect(bodyOf(res)).toEqual({ error: 'bad-period', retryable: false })
  }
})

test('RA answers the viewer own period, never cached, and ignores ?user=', async () => {
  const res = await call('source=ra&kind=week&start=2026-11-02&user=someone')
  expect(res.status).toBe(200)
  expect(bodyOf(res)).toEqual({ achievements: [item] })
  expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  expect(loadRaPeriod).toHaveBeenCalledWith('7', 'ivan', 'key', 'week', '2026-11-02')
  // The helper gets no request, so it has no `?user=` to honour.
  expect(requireRaSession).toHaveBeenCalledWith()
})

test('Steam and PSN answer in their own language and their helpers get no request', async () => {
  expect((await call('source=steam&kind=month&start=2026-11-01&lang=es&user=x')).status).toBe(200)
  expect(loadSteamPeriod).toHaveBeenCalledWith({ id: '7', steamid: '765', apiKey: 'k' }, 'spanish', 'month', '2026-11-01')
  expect(requireSteamSession).toHaveBeenCalledWith()
  await call('source=steam&kind=month&start=2026-11-01&lang=german')
  expect(loadSteamPeriod).toHaveBeenLastCalledWith(expect.anything(), 'german', 'month', '2026-11-01')
  expect((await call('source=psn&kind=day&start=2026-11-02&lang=es&user=x')).status).toBe(200)
  expect(loadPsnPeriod).toHaveBeenCalledWith('acc', 'es-ES', 'day', '2026-11-02')
  expect(requirePsnSession).toHaveBeenCalledWith()
})

test('not signed in or linked is the helper own answer', async () => {
  const response = { status: 401 }
  ;(requireRaSession as jest.Mock).mockResolvedValue({ ok: false, response })
  expect(await call('source=ra&kind=day&start=2026-11-02')).toBe(response)
  expect(loadRaPeriod).not.toHaveBeenCalled()
})

test('a platform that fails is a 502 to try again', async () => {
  ;(loadRaPeriod as jest.Mock).mockRejectedValue(new Error('throttled'))
  const res = await call('source=ra&kind=day&start=2026-11-02')
  expect(res.status).toBe(502)
  expect(bodyOf(res)).toEqual({ error: 'upstream', retryable: true })
})

test('a database that fails under PSN is a 503, and a sync under way a 202', async () => {
  ;(loadPsnPeriod as jest.Mock).mockRejectedValueOnce(new Error('db'))
  const down = await call('source=psn&kind=day&start=2026-11-02')
  expect(down.status).toBe(503)
  expect(bodyOf(down)).toEqual({ error: 'unavailable', retryable: true })
  ;(loadPsnPeriod as jest.Mock).mockRejectedValueOnce(new PsnSyncing())
  expect((await call('source=psn&kind=day&start=2026-11-02')).status).toBe(202)
})
