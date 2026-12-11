import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cronRefusal } from '@/lib/secrets'
import { runWrapPass } from '@/lib/wrapJob'
import { activePass } from '@/utils/wrapWindow'

/** The function may run this long; the pass stops in time to answer. */
export const maxDuration = 60
const BUDGET_MS = 55_000

/**
 * The annual wrap's builder (#172, docs/wrap-plan.md), from Vercel Cron (vercel.json). Pass 1 runs from 24 December
 * 10:00 UTC (the first zone to reach the 25th), pass 2 from 25 December 12:00 UTC (the last one): each builds the
 * snapshots still missing, one player at a time, and when none are left the comparisons. Several runs are
 * scheduled in each window: a run that stops for time (`remaining`) is picked up by the next.
 *
 * Outside both windows it does nothing, unless forced with `?force=1` (and `&pass=1|2`, `&year=`): for the owner's
 * tests on pre. Vercel sends `Authorization: Bearer $CRON_SECRET`; without the variable the route refuses everyone.
 */
export async function GET(req: NextRequest) {
  const deadline = Date.now() + BUDGET_MS
  const refused = cronRefusal(req)
  if (refused) return refused

  const params = req.nextUrl.searchParams
  const year = Number(params.get('year')) || new Date().getUTCFullYear()
  const forced = params.get('force') === '1'
  const pass = forced ? (params.get('pass') === '2' ? 2 : 1) : activePass(Date.now(), year)
  if (!pass) return NextResponse.json({ skipped: 'outside-window' })

  try {
    return NextResponse.json(await runWrapPass(year, pass, deadline))
  } catch (err) {
    console.error('[cron wrap]', err)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
