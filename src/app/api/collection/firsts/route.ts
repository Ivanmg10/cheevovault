import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { loadFirsts } from '@/lib/collectionFirsts'
import { canUseXbox } from '@/utils/xboxAccess'

/**
 * The day each of the viewer's finished games was first played, for the collection page's "first to last"
 * (see loadFirsts). Only the viewer's own and only the database: it reads the session, never `?user=`, and
 * never a platform.
 */
export async function GET() {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  try {
    const firsts = await loadFirsts(Number(auth.id), canUseXbox(auth.user.admin))
    return NextResponse.json({ firsts }, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
  } catch (err) {
    // A 5xx, so the client asks again.
    console.error('[collection/firsts]', err)
    return NextResponse.json({ error: 'unavailable', retryable: true }, { status: 503 })
  }
}
