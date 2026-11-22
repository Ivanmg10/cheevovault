import { NextResponse } from 'next/server'
import { logAdminAction, requireAdmin } from '@/lib/adminAuth'
import { queryRows } from '@/lib/queryRows'
import { buildWrap, WrapUnavailable } from '@/lib/wrapBuild'
import { runWrapPass } from '@/lib/wrapJob'
import { saveWrapSnapshot } from '@/lib/wrapStore'

export const maxDuration = 60
const BUDGET_MS = 55_000

/**
 * "Build now" for the annual wrap (#172), outside its window, so the owner can try it on pre long before 24 December.
 * POST `{ userId, year?, pass? }` builds that player's snapshot (their own, again, unless they have already seen the
 * story); POST `{ all: true, year?, pass? }` runs the same resumable pass the cron runs (call it again while it
 * answers `remaining`). Answers counts only, never a player's wrap: it is private to them.
 */
export async function POST(req: Request) {
  const auth = await requireAdmin(req)
  if (!auth.ok) return auth.response

  const body = (await req.json().catch(() => null)) as { userId?: unknown; all?: unknown; year?: unknown; pass?: unknown } | null
  const year = body?.year === undefined ? new Date().getUTCFullYear() : body.year
  const pass = body?.pass === undefined ? 1 : body.pass
  const valid = Number.isInteger(year) && (year as number) >= 2025 && (year as number) <= 2100 && (pass === 1 || pass === 2)
  if (!body || !valid || (body.all !== true && !Number.isInteger(body.userId))) {
    return NextResponse.json({ error: 'invalid-body' }, { status: 400 })
  }

  try {
    if (body.all === true) {
      const run = await runWrapPass(year as number, pass as 1 | 2, Date.now() + BUDGET_MS)
      await logAdminAction(auth.admin, 'wrap-build', null, { all: true, year, pass, built: run.built })
      return NextResponse.json(run)
    }
    const [target] = await queryRows<{ id: number; username: string }>('SELECT id, username FROM users WHERE id = $1', [body.userId])
    if (!target) return NextResponse.json({ error: 'not-found' }, { status: 404 })
    const snapshot = await buildWrap(target.id, year as number, pass as 1 | 2)
    const saved = snapshot ? await saveWrapSnapshot(target.id, snapshot) : false
    await logAdminAction(auth.admin, 'wrap-build', target, { year, pass, saved })
    return NextResponse.json({
      saved,
      counts: snapshot && { unlocks: snapshot.unlocks.length, games: snapshot.gamesPlayed, completed: snapshot.completed.length, platforms: snapshot.platforms, failed: snapshot.failed },
    })
  } catch (err) {
    if (err instanceof WrapUnavailable) return NextResponse.json({ error: 'unavailable', failed: err.failed }, { status: 502 })
    console.error('[admin/wrap POST]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
