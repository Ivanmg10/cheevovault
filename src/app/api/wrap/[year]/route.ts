import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { wrapPreviewOn } from '@/lib/wrapMode'
import { readWrapSnapshot } from '@/lib/wrapStore'
import { wrapYear } from '@/utils/wrap'

/**
 * The signed-in player's own wrap of a year (#172): the snapshot the job built ahead, and whether they have seen the
 * story. It reads the session's own row and nothing else, never a name in the URL, and never a platform. Private,
 * so no shared cache. `404 wrap-not-ready` is "not built yet" (or an older shape the job will rebuild): the page
 * says so, and asking again later may find it.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ year: string }> }) {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  const year = Number((await params).year)
  if (!Number.isInteger(year) || !wrapYear(year)) return NextResponse.json({ error: 'invalid-year', retryable: false }, { status: 400 })

  try {
    const stored = await readWrapSnapshot(Number(auth.id), year)
    // `preview`: the page may offer to build it now (`POST /api/wrap/[year]/build`).
    if (!stored) return NextResponse.json({ error: 'wrap-not-ready', retryable: false, ...(wrapPreviewOn() && { preview: true }) }, { status: 404 })
    return NextResponse.json(stored, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
  } catch (err) {
    console.error('[wrap]', err)
    return NextResponse.json({ error: 'upstream', retryable: true }, { status: 500 })
  }
}
