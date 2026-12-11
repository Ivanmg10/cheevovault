import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { reserveAttempt } from '@/lib/attemptLimit'
import { buildWrap, WrapUnavailable } from '@/lib/wrapBuild'
import { wrapPreviewOn } from '@/lib/wrapMode'
import { saveWrapSnapshot } from '@/lib/wrapStore'
import { wrapYear } from '@/utils/wrap'

export const maxDuration = 60

/**
 * Builds the signed-in player's own wrap of a year now, as a preview (pass 0, cut at this moment), so the page can be
 * tried before 24 December (#172). Only while `WRAP_PREVIEW` is on, only for the session's own account, and a few
 * times an hour: it reads the player's platforms. The real job rebuilds a preview in December and never leaves it
 * in place. Answers counts, never the wrap itself.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ year: string }> }) {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response
  if (!wrapPreviewOn()) return NextResponse.json({ error: 'wrap-preview-off', retryable: false }, { status: 403 })

  const year = Number((await params).year)
  if (!Number.isInteger(year) || !wrapYear(year)) return NextResponse.json({ error: 'invalid-year', retryable: false }, { status: 400 })

  const attempt = await reserveAttempt('wrap-build', `user:${auth.id}`)
  if (!attempt.allowed) {
    await attempt.release()
    return NextResponse.json({ error: 'too-many', retryable: false }, { status: 429 })
  }

  try {
    const snapshot = await buildWrap(Number(auth.id), year, 0)
    if (!snapshot) {
      await attempt.release()
      return NextResponse.json({ error: 'nothing-linked', retryable: false }, { status: 409 })
    }
    if (!(await saveWrapSnapshot(Number(auth.id), snapshot))) {
      await attempt.release()
      return NextResponse.json({ error: 'wrap-already-built', retryable: false }, { status: 409 })
    }
    return NextResponse.json({ saved: true, counts: { unlocks: snapshot.unlocks.length, games: snapshot.gamesPlayed, completed: snapshot.completed.length, platforms: snapshot.platforms, failed: snapshot.failed } })
  } catch (err) {
    // A failure on our side or the platforms' never spends one of the player's tries.
    await attempt.release()
    if (err instanceof WrapUnavailable) return NextResponse.json({ error: 'wrap-unavailable', retryable: true, failed: err.failed }, { status: 503 })
    console.error('[wrap build]', err)
    return NextResponse.json({ error: 'upstream', retryable: true }, { status: 500 })
  }
}
