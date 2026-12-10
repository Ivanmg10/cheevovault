import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import type { PsnAdminProblem } from '@/lib/psnAdminAlerts'

const asProblems = (data: unknown): PsnAdminProblem[] | null => {
  const problems = (data as { problems?: unknown } | null)?.problems
  return Array.isArray(problems) ? (problems as PsnAdminProblem[]) : null
}

const NONE: PsnAdminProblem[] = []

/**
 * What is wrong with the PlayStation accounts the app runs on (`GET /api/admin/psn/alerts`): only an admin asks,
 * everybody else never calls it. Empty until it answers.
 */
export function usePsnAdminAlerts(): PsnAdminProblem[] {
  const { data: session, status } = useAuthSession()
  const admin = status === 'authenticated' && session?.user?.admin === true
  const { data } = useRetryingRead(admin ? '/api/admin/psn/alerts' : null, { parse: asProblems })
  return data ?? NONE
}
