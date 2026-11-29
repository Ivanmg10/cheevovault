'use client'

import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { formatDay, utcDay } from '@/utils/dates'
import { plural } from '@/utils/utils'
import type { PsnAdminProblem } from '@/lib/psnAdminAlerts'

/** One thing wrong with a PlayStation account of the app, in a sentence, with the way to the panel that renews it. */
export default function PsnAdminAlertLine({ problem }: { problem: PsnAdminProblem }) {
  const { T, lang } = useLanguage()
  const { env, label, kind, daysLeft, expiresAt } = problem
  const where = env === 'PRE' ? T.psnAlert.onPre : env === 'PRO' ? T.psnAlert.onPro : null
  const text =
    kind === 'quarantined'
      ? T.psnAlert.quarantined
      : daysLeft === 0
        ? T.psnAlert.npssoToday
        : T.psnAlert.npsso
            .replace('{days}', plural(daysLeft ?? 0, T.plurals.days, lang))
            .replace('{date}', formatDay(utcDay(expiresAt ?? 0), lang))

  return (
    <p className="text-text-main/90">
      {where && <strong className="text-danger font-bold">{where} </strong>}
      {text.replace('{label}', label)}{' '}
      <Link href="/user?admin=psn" className="font-semibold text-danger underline underline-offset-2 rounded-chip focus-ring">
        {T.psnAlert.renew}
      </Link>
    </p>
  )
}
