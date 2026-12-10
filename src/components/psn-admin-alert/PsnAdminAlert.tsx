'use client'

import AlertStrip from '@/components/ui/AlertStrip'
import PsnAdminAlertLine from './psn-admin-alert-line/PsnAdminAlertLine'
import { useLanguage } from '@/context/LanguageContext'
import { usePsnAdminAlerts } from '@/hooks/usePsnAdminAlerts'
import { useStorageValue } from '@/hooks/useStorageValue'
import { utcDay } from '@/utils/dates'
import type { PsnAdminProblem } from '@/lib/psnAdminAlerts'

const CLOSED_KEY = 'psn-admin-alert-closed'

/** What the problems are, as one string: the X remembers it, so a different set of problems shows the strip again. */
const fingerprint = (problems: PsnAdminProblem[]) =>
  problems
    .map((p) => `${p.env ?? 'local'}:${p.label}:${p.kind}${p.kind === 'npsso' ? `:${utcDay(p.expiresAt ?? 0)}` : ''}`)
    .sort()
    .join('|')

/**
 * The red strip at the top of every page, only for an admin, when an account of the PlayStation pool is quarantined
 * or its NPSSO expires within 7 days (on production, pre's pool too). The X hides it for that exact set of problems.
 */
export default function PsnAdminAlert() {
  const { T } = useLanguage()
  const problems = usePsnAdminAlerts()
  const [closed, setClosed] = useStorageValue(CLOSED_KEY)
  const seen = fingerprint(problems)

  // `undefined` is the server and the hydration: nothing flashes before the browser says what was closed.
  if (problems.length === 0 || closed === undefined || closed === seen) return null
  return (
    <AlertStrip onClose={() => setClosed(seen)} closeLabel={T.psnAlert.close}>
      {problems.map((p) => (
        <PsnAdminAlertLine key={`${p.env}:${p.label}:${p.kind}`} problem={p} />
      ))}
    </AlertStrip>
  )
}
