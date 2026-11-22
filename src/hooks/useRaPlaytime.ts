import { useMemo } from 'react'
import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import { useHiddenGames } from '@/context/HiddenGamesContext'
import { useSubject } from '@/context/SubjectContext'
import type { KnownPlaytime } from '@/lib/playtimeDays'

/** A good answer: a total and a map of minutes per game. */
function asKnown(raw: unknown): KnownPlaytime | null {
  const read = raw as Partial<KnownPlaytime> | null
  if (!read || typeof read.total !== 'number' || !read.games || typeof read.games !== 'object') return null
  return { total: read.total, games: read.games }
}

/**
 * The hours of RetroAchievements already kept for the signed-in player (`GET /api/ra/playtime`, database only, #227),
 * without the games they hid. It loads on its first reader and asks for nothing unless an RA account is linked, and
 * never on someone else's profile (the hours are the viewer's own). `minutes` is null until the answer is in, so a
 * total that adds it never shows a number that then jumps.
 */
export function useRaPlaytime() {
  const { data: session, status } = useAuthSession()
  const subject = useSubject()
  const { isHidden } = useHiddenGames()
  const user = session?.user?.id ? String(session.user.id) : undefined
  const wanted = Boolean(user && session?.user?.raLinked === true && !subject)
  const read = useRetryingRead<KnownPlaytime>(wanted ? '/api/ra/playtime' : null, { parse: asKnown, keepFor: user })

  const minutes = useMemo(() => {
    if (!read.data) return null
    return Object.entries(read.data.games).reduce((sum, [id, m]) => (isHidden(Number(id), 'ra') ? sum : sum + m), 0)
  }, [read.data, isHidden])

  return { minutes, isLoading: !subject && (status === 'loading' || read.isLoading), error: read.error, refetch: read.refetch }
}
