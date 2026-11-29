import { NextResponse } from 'next/server'
import { requireAdminRole } from '@/lib/adminAuth'
import { loadPsnAdminProblems } from '@/lib/psnAdminAlerts'

/**
 * GET: what is wrong in the PSN pool, for the admin warning strip on every page (#230): labels, kinds, days and dates
 * only. Owner's exception (2026-11-29) to "every admin route starts with `requireAdmin(req)`": it asks for the admin
 * role but not the unlock, whose cookie lives 15 minutes and only on /api/admin, so a warning behind it would almost
 * never show. Never a token, NPSSO, hint, online ID or avatar. A read: no `logAdminAction`.
 */
export async function GET() {
  const auth = await requireAdminRole()
  if (!auth.ok) return auth.response
  try {
    const problems = await loadPsnAdminProblems()
    return NextResponse.json({ problems }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    console.error('[admin/psn/alerts]', err)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
