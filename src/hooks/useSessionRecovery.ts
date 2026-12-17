'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getSession } from 'next-auth/react'

const RECOVERY_AT = 'session-recovery-at'

function mayReload() {
  try {
    const last = sessionStorage.getItem(RECOVERY_AT)
    const now = Date.now()
    if (last !== null && now - Number(last) < 60_000) return false
    sessionStorage.setItem(RECOVERY_AT, String(now))
    return true
  } catch {
    // Without a persistent mark a reload could loop.
    return false
  }
}

/**
 * The server only renders home with a session, so a missing client session
 * warrants one more read. If it comes back, only a reload resyncs the stale
 * provider (next-auth's update() does nothing without a session). Otherwise sign in.
 */
export function useSessionRecovery(active: boolean): void {
  const router = useRouter()

  useEffect(() => {
    if (!active) return
    let cancelled = false
    getSession().then(session => {
      if (cancelled) return
      if (session && mayReload()) window.location.reload()
      else router.replace('/authPage')
    }).catch(() => {
      if (!cancelled) router.replace('/authPage')
    })
    return () => { cancelled = true }
  }, [active, router])
}
