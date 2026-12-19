import { useEffect, useState } from 'react'
import { getSession, signIn, signOut } from 'next-auth/react'
import { useStorageValue } from './useStorageValue'
import { useWhenChanged } from './useWhenChanged'
import { safeNext } from '@/utils/safeNext'

export type MockPersona = {
  username: string
  password?: string
  label: string
  color: string
  landing: string
}

const SIGNED_OUT = {
  username: 'signed-out', label: 'Signed out (landing and sign-in)', color: 'text-secondary', landing: '/',
}

function readPersonas(): MockPersona[] {
  try {
    const data = JSON.parse(process.env.NEXT_PUBLIC_MOCK_PERSONAS || '[]')
    const fields = ['username', 'password', 'label', 'color', 'landing']
    if (Array.isArray(data) && data.every(p => p && p.username !== SIGNED_OUT.username &&
      fields.every(key => typeof p[key] === 'string' && p[key].trim()))) {
      return [...data, SIGNED_OUT]
    }
  } catch {
    // A malformed dev environment can still show the signed-out view.
  }
  return [SIGNED_OUT]
}

function visit(path: string | null) {
  if (path === null) window.location.reload()
  else window.location.assign(path)
}

async function switchSession(persona: MockPersona, hasSession: boolean) {
  if (hasSession) await signOut({ redirect: false })
  if (!persona.password) return true
  const { username, password } = persona
  const result = await signIn('credentials', { redirect: false, username, password })
  return !!result?.ok && !result.error
}

export function useMockPersona(navigate = visit) {
  const [personas] = useState(readPersonas)
  const [stored, store] = useStorageValue('cv-mock-persona')
  const [attempt, mark] = useStorageValue('cv-mock-attempt', 'session')
  const [choice, setChoice] = useState<MockPersona | null>(null)
  const [status, setStatus] = useState<'busy' | 'ready' | 'error'>('busy')
  const current = personas.find(p => p.username === stored) ?? personas[0]
  useWhenChanged([current], () => setStatus('busy'))

  useEffect(() => {
    if (stored === undefined || attempt === undefined || status !== 'busy') return
    let cancelled = false
    const { username, password, landing } = current

    async function sync() {
      const session = await getSession()
      if (cancelled) return
      const matches = password ? session?.user.name === username : !session
      if (!matches && attempt === username) {
        setStatus('error')
        return
      }
      const ok = matches || await switchSession(current, !!session)
      if (cancelled) return
      setStatus(ok ? 'ready' : 'error')
      // Keep the marker across navigation until the new page confirms the session.
      mark(matches ? null : username)
      if (!ok) return
      if (choice === current) navigate(safeNext(landing))
      else if (!matches) {
        const { pathname, search } = window.location
        navigate(password && pathname === '/authPage' ? safeNext(new URLSearchParams(search).get('next')) : null)
      }
    }

    sync().catch(() => {
      if (cancelled) return
      setStatus('error')
      mark(username)
    })
    return () => { cancelled = true }
  }, [attempt, choice, current, mark, navigate, status, stored])

  function choose(username: string) {
    const persona = personas.find(p => p.username === username)
    if (!persona || status === 'busy') return
    setChoice(persona)
    setStatus('busy')
    mark(null)
    store(username)
  }

  return { current, personas, choose, busy: status === 'busy', error: status === 'error' }
}
