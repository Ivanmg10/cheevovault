import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { loadBestPeriods } from '@/lib/bestPeriods'
import { canUseXbox } from '@/utils/xboxAccess'

/**
 * The viewer's best day, week and month over the whole history, in Vault Points of every platform added up, for the main page's Best performance
 * (see loadBestPeriods). Only the viewer's own and only the database: it reads the session, never `?user=`, and never a
 * platform.
 */
export async function GET() {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  try {
    const periods = await loadBestPeriods(Number(auth.id), canUseXbox(auth.user.admin))
    return NextResponse.json({ periods }, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
  } catch (err) {
    // A 5xx, so the client asks again.
    console.error('[me/best-periods]', err)
    return NextResponse.json({ error: 'unavailable', retryable: true }, { status: 503 })
  }
}
