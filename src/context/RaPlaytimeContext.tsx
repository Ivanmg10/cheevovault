'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuthSession } from '@/hooks/useAuthSession'
import { useRetryingRead } from '@/hooks/useRetryingRead'
import { useHiddenGames } from '@/context/HiddenGamesContext'
import { useSubject } from '@/context/SubjectContext'
import type { KnownPlaytime } from '@/lib/playtimeDays'

type CtxType = {
  /** The signed-in player's RA minutes per game id, null until the answer is in. */
  games: Record<string, number> | null
  /** Their total without the hidden games, null until the answer is in. */
  minutes: number | null
  isLoading: boolean
  error: boolean
  refetch: () => void
}

type ProviderValue = CtxType & { request: () => void }

const Ctx = createContext<ProviderValue>({ games: null, minutes: null, isLoading: false, error: false, refetch: () => {}, request: () => {} })

/** A good answer: a total and a map of minutes per game. */
function asKnown(raw: unknown): KnownPlaytime | null {
  const read = raw as Partial<KnownPlaytime> | null
  if (!read || typeof read.total !== 'number' || !read.games || typeof read.games !== 'object') return null
  return { total: read.total, games: read.games }
}

/**
 * The hours of RetroAchievements already kept for the signed-in player (`GET /api/ra/playtime`, database only, #227),
 * read once for every row, card and total that shows them. It loads on its first reader and asks for nothing unless an
 * RA account is linked. It sits above the subject's providers, so a reader refuses on someone else's profile itself
 * (`useRaPlaytime`): the hours are the viewer's own.
 */
export function RaPlaytimeProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useAuthSession()
  const { isHidden } = useHiddenGames()
  const [wanted, setWanted] = useState(false)
  const request = useCallback(() => setWanted(true), [])
  const user = session?.user?.id ? String(session.user.id) : undefined
  const canFetch = Boolean(user && session?.user?.raLinked === true)
  const read = useRetryingRead<KnownPlaytime>(canFetch && wanted ? '/api/ra/playtime' : null, { parse: asKnown, keepFor: user })

  const minutes = useMemo(() => {
    if (!read.data) return null
    return Object.entries(read.data.games).reduce((sum, [id, m]) => (isHidden(Number(id), 'ra') ? sum : sum + m), 0)
  }, [read.data, isHidden])

  const isLoading = status === 'loading' || (canFetch && (!wanted || read.isLoading))
  const games = read.data?.games ?? null
  const { error, refetch } = read
  const value = useMemo(() => ({ games, minutes, isLoading, error, refetch, request }), [games, minutes, isLoading, error, refetch, request])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Reading the hours is what asks for them (the first reader starts the load), and never on someone else's profile. */
export function useRaPlaytime(): CtxType {
  const { request, ...value } = useContext(Ctx)
  const subject = useSubject()
  useEffect(() => {
    if (!subject) request()
  }, [request, subject])
  if (subject) return { games: null, minutes: null, isLoading: false, error: false, refetch: value.refetch }
  return value
}

/** One RA game's minutes of the signed-in player: null for 0, missing, or someone else's profile. */
export function useRaGameMinutes(gameId: number | string | null | undefined): number | null {
  const { games } = useRaPlaytime()
  if (gameId === null || gameId === undefined) return null
  return games?.[String(gameId)] || null
}
