import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { wrapPreviewOn } from '@/lib/wrapMode'
import { readWrapStatus } from '@/lib/wrapStore'
import { wrapYear } from '@/utils/wrap'

/**
 * The light read of the player's own wrap (#172, the way in): `{ ready, seen, preview, figures? }`, what the top bar's seal
 * and the home's banner need and nothing more. Database only (the figures are taken out of the snapshot's JSON in SQL),
 * never a platform, never another player's. "Not ready" is a 200 with `ready: false`: the entry just does not show. Private.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ year: string }> }) {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  const year = Number((await params).year)
  if (!Number.isInteger(year) || !wrapYear(year)) return NextResponse.json({ error: 'invalid-year', retryable: false }, { status: 400 })

  try {
    const status = await readWrapStatus(Number(auth.id), year)
    const preview = wrapPreviewOn()
    const body = status ? { ready: true, seen: status.seen, preview, figures: status.figures } : { ready: false, seen: false, preview }
    return NextResponse.json(body, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
  } catch (err) {
    console.error('[wrap status]', err)
    return NextResponse.json({ error: 'upstream', retryable: true }, { status: 500 })
  }
}
