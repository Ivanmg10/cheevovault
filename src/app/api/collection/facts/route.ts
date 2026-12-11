import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { loadCollectionFacts } from '@/lib/collectionFacts'

/**
 * What the collection page's charts read that the libraries lack: how rare the hardest trophy of the viewer's
 * PlayStation games is and the release year of the games in their groups (see loadCollectionFacts). Only the viewer's
 * own and only the database: it reads the session, never `?user=`, and never a platform.
 */
export async function GET() {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  try {
    const facts = await loadCollectionFacts(Number(auth.id), auth.user.psnaccountid)
    return NextResponse.json(facts, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } })
  } catch (err) {
    // A 5xx, so the client asks again.
    console.error('[collection/facts]', err)
    return NextResponse.json({ error: 'unavailable', retryable: true }, { status: 503 })
  }
}
