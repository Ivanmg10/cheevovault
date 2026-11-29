import { NextRequest, NextResponse } from 'next/server'
import { requirePsnSession, requireRaSession, requireSteamSession } from '@/lib/apiAuth'
import { psnFailure, psnLanguage, PsnSyncing } from '@/lib/psnClient'
import { loadPsnPeriod, loadRaPeriod, loadSteamPeriod } from '@/lib/periodAchievements'
import { parseSteamLanguage, toSteamLanguage } from '@/utils/steamLanguage'
import { periodRange, type PeriodKind } from '@/utils/periodRange'
import type { RecentAchievement } from '@/types/types'

const KINDS: readonly string[] = ['day', 'week', 'month']
const NO_STORE = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' }

const refuse = (error: string, status: number, retryable: boolean) => NextResponse.json({ error, retryable }, { status })

/** Steam's own name for the language ("spanish", as the other Steam routes get it) or the app's code ("es", as the hook sends it). */
const steamLanguage = (lang: string | null) => {
  const named = parseSteamLanguage(lang)
  return named === 'english' ? toSteamLanguage(lang) : named
}

type Reader = { ok: true; load: () => Promise<RecentAchievement[]> } | { ok: false; response: NextResponse }

/** The viewer's session for a platform and what to read with it. The helpers are never given the request: no `?user=`. */
async function reader(source: 'ra' | 'steam' | 'psn', lang: string | null, kind: PeriodKind, start: string): Promise<Reader> {
  if (source === 'ra') {
    const auth = await requireRaSession()
    if (!auth.ok) return auth
    const { id, rausername, raid } = auth.session
    return { ok: true, load: () => loadRaPeriod(id, rausername, raid, kind, start) }
  }
  if (source === 'steam') {
    const auth = await requireSteamSession()
    if (!auth.ok) return auth
    return { ok: true, load: () => loadSteamPeriod(auth.session, steamLanguage(lang), kind, start) }
  }
  const auth = await requirePsnSession()
  if (!auth.ok) return auth
  return { ok: true, load: () => loadPsnPeriod(auth.session.psnaccountid, psnLanguage(lang), kind, start) }
}

/**
 * The achievements of one Vault Points period (a UTC day, Monday-UTC week or month), for the main page's Best performance:
 * RA through its cache (a closed period is kept a month), Steam and PSN from what the database keeps. Always the viewer's
 * own. Xbox has no route: its year is already in the browser.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const source = params.get('source')
  const kind = params.get('kind') ?? ''
  const start = params.get('start') ?? ''
  if (source !== 'ra' && source !== 'steam' && source !== 'psn') return refuse('unsupported', 400, false)
  if (!KINDS.includes(kind) || !periodRange(kind as PeriodKind, start)) return refuse('bad-period', 400, false)

  const read = await reader(source, params.get('lang'), kind as PeriodKind, start)
  if (!read.ok) return read.response
  try {
    return NextResponse.json({ achievements: await read.load() }, { headers: NO_STORE })
  } catch (err) {
    if (err instanceof PsnSyncing) return psnFailure(err, 'me/period-achievements')
    console.error('[me/period-achievements]', source, err)
    // A 5xx, so the client asks again: PSN is read from the database, RA and Steam from their platforms.
    return source === 'psn' ? refuse('unavailable', 503, true) : refuse('upstream', 502, true)
  }
}
