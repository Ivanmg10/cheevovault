import { prePoolStatus, psnPoolEnv, psnPoolStatus } from '@/lib/psnPoolStatus'
import { daysUntil } from '@/utils/psnPool'
import type { PsnPoolStatus } from '@/types/psnPool'

/** An account of the pool that needs the owner: only its label, never a token, NPSSO, hint or online ID. */
export type PsnAdminProblem = {
  env: 'PRO' | 'PRE' | null
  label: string
  kind: 'quarantined' | 'npsso'
  daysLeft?: number
  expiresAt?: number
}

/** The warning starts this many days before an NPSSO dies. */
const WARN_DAYS = 7

/** What is wrong in one pool: an account Sony refused, or a sign-in that dies within 7 days. Paused accounts are on purpose. */
export function psnAdminProblems(status: PsnPoolStatus, env: PsnAdminProblem['env'], now = Date.now()): PsnAdminProblem[] {
  return status.accounts.flatMap((a): PsnAdminProblem[] => {
    if (a.status === 'paused') return []
    const out: PsnAdminProblem[] = []
    if (a.status === 'quarantined') out.push({ env, label: a.label, kind: 'quarantined' })
    const daysLeft = daysUntil(a.npssoExpiresAt, now)
    if (daysLeft !== null && daysLeft <= WARN_DAYS) out.push({ env, label: a.label, kind: 'npsso', daysLeft, expiresAt: a.npssoExpiresAt! })
    return out
  })
}

/** This deployment's pool, and on production pre's too. A failing pre read is logged and left out. */
export async function loadPsnAdminProblems(now = Date.now()): Promise<PsnAdminProblem[]> {
  const env = psnPoolEnv()
  const problems = psnAdminProblems(await psnPoolStatus(now), env, now)
  if (env !== 'PRO') return problems
  try {
    const pre = await prePoolStatus(now)
    if (pre) problems.push(...psnAdminProblems(pre, 'PRE', now))
  } catch (err) {
    console.error('[psnAdminAlerts] pre pool', err)
  }
  return problems
}
