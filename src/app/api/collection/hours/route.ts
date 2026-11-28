import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { loadCollectionHours } from '@/lib/collectionHours'

/**
 * The hours kept per day of the viewer's finished games, for the collection page's "hours of each 100 %" chart (see
 * loadCollectionHours). Only the viewer's own and only the database: it reads the session, never `?user=`, and never a
 * platform.
 */
export async function GET() {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  try {
    const rows = await loadCollectionHours(Number(auth.id))
    return NextResponse.json({ rows }, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
  } catch (err) {
    // A 5xx, so the client asks again.
    console.error('[collection/hours]', err)
    return NextResponse.json({ error: 'unavailable', retryable: true }, { status: 503 })
  }
}
