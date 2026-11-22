import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { cachedJson } from '@/lib/httpCache'
import { loadKnownPlaytime } from '@/lib/playtimeDays'

const TTL = 60 * 1000

/**
 * The hours of RetroAchievements already kept for the signed-in user (`playtime_days`, #227): the latest total
 * of each game and their sum. Database only, never RA, and only the session user's own rows.
 */
export async function GET() {
  const auth = await requireSession()
  if (!auth.ok) return auth.response

  try {
    return cachedJson(await loadKnownPlaytime(auth.id, 'ra'), TTL)
  } catch (err) {
    console.error('[ra/playtime]', err)
    return NextResponse.json({ error: 'unavailable', retryable: true }, { status: 503 })
  }
}
