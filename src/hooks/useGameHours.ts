import { useMemo } from 'react'
import type { GameSource } from '@/types/game'
import { useSubject } from '@/context/SubjectContext'
import { useGamesData } from '@/context/GamesDataContext'
import { useSteamGamesData } from '@/context/SteamGamesDataContext'
import { usePsnGamesData } from '@/context/PsnGamesDataContext'
import { useRecentHours } from '@/hooks/useRecentHours'
import { gameHref } from '@/utils/gameRef'
import { raImageUrl } from '@/utils/raAssets'

export type GameHours = { source: GameSource; id: number; title: string; icon?: string; subtitle?: string; href: string; minutes: number }

/**
 * The hours of the last 30 days of the platform picked at the top of the page, each matched to its game of the
 * visible library (hidden games and unticked consoles drop out), most first. Xbox keeps no hours per day: it asks
 * for nothing. Whole only once the library is in too, so `isLoading` covers both.
 */
export function useGameHours(platform: GameSource) {
  const subject = useSubject()
  const { hours, isLoading: hoursLoading, error, refetch } = useRecentHours(platform !== 'xbox')
  const { all: raGames, isLoading: raLoading } = useGamesData()
  const { library: steamGames, libraryLoading: steamLoading } = useSteamGamesData()
  const { library: psnGames, libraryLoading: psnLoading } = usePsnGamesData()
  const isLoading = platform !== 'xbox' && (hoursLoading || (platform === 'ra' ? raLoading : platform === 'steam' ? steamLoading : psnLoading))

  const rows = useMemo<GameHours[]>(() => {
    if (platform === 'xbox' || !hours) return []
    return hours[platform].flatMap((h): GameHours[] => {
      if (platform === 'steam') {
        const g = steamGames.find((s) => s.id === Number(h.gameKey))
        return g ? [{ source: 'steam', id: g.id, title: g.title, icon: g.imageIcon, subtitle: g.consoleName, href: gameHref('steam', g.id, subject), minutes: h.minutes }] : []
      }
      if (platform === 'ra') {
        const g = raGames.find((r) => r.GameID === Number(h.gameKey))
        return g ? [{ source: 'ra', id: g.GameID, title: g.Title, icon: raImageUrl(g.ImageIcon), subtitle: g.ConsoleName, href: gameHref('ra', g.GameID, subject), minutes: h.minutes }] : []
      }
      // A played title can sit behind several trophy sets (a collection): the row is the title, linked to its set.
      const g = psnGames.find((p) => p.playedAs.includes(h.gameKey))
      return g ? [{ source: 'psn', id: g.id, title: h.title ?? g.title, icon: h.iconUrl ?? g.imageIcon, subtitle: g.consoleName, href: gameHref('psn', g.id, subject), minutes: h.minutes }] : []
    })
  }, [platform, hours, steamGames, raGames, psnGames, subject])

  return { rows, isLoading, error: platform !== 'xbox' && error, refetch }
}
