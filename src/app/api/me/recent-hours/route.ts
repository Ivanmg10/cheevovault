import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { loadRecentHours } from '@/lib/recentHours'

/**
 * The hours of the viewer's last 30 days per game, for the home page's "Most hours" card (see loadRecentHours). Only
 * the viewer's own and only the database: it reads the session, never `?user=`, and never a platform.
 */
export async function GET() {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  try {
    const hours = await loadRecentHours(Number(auth.id), auth.user.psnaccountid ?? null)
    return NextResponse.json({ hours }, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
  } catch (err) {
    // A 5xx, so the client asks again.
    console.error('[me/recent-hours]', err)
    return NextResponse.json({ error: 'unavailable', retryable: true }, { status: 503 })
  }
}
