import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/apiAuth'
import { markWrapStorySeen } from '@/lib/wrapStore'
import { wrapYear } from '@/utils/wrap'

/**
 * The signed-in player has seen the story of their wrap of a year (#172), or skipped it: later visits open the page.
 * It marks the session's own row and nothing else, never a name in the URL, and only while it is still unmarked, so
 * calling it again is harmless (it answers `seen: true` either way). `404 wrap-not-ready` is "no wrap built to mark".
 */
export async function POST(_req: Request, { params }: { params: Promise<{ year: string }> }) {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  const year = Number((await params).year)
  if (!Number.isInteger(year) || !wrapYear(year)) return NextResponse.json({ error: 'invalid-year', retryable: false }, { status: 400 })

  try {
    const done = await markWrapStorySeen(Number(auth.id), year)
    if (done === 'none') return NextResponse.json({ error: 'wrap-not-ready', retryable: false }, { status: 404 })
    return NextResponse.json({ seen: true })
  } catch (err) {
    console.error('[wrap seen]', err)
    return NextResponse.json({ error: 'upstream', retryable: true }, { status: 500 })
  }
}
