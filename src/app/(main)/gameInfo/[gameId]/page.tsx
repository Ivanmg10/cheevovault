'use client'

import { notFound, useParams } from 'next/navigation'
import { GAME_COLUMN } from '@/components/game-page-states/gameSectionWidth'
import { useLanguage } from '@/context/LanguageContext'
import { useGameInfo } from '@/hooks/useGameInfo'
import Button from '@/components/ui/Button'
import GameInfoSkeleton from '@/components/game-info-skeleton/GameInfoSkeleton'
import { raBoxRatio } from '@/utils/coverRatio'
import GameInfoHeroBackground from '@/components/game-info-hero-background/GameInfoHeroBackground'
import GameInfoHeader from '@/components/game-info-header/GameInfoHeader'
import GameInfoTable from '@/components/game-info-table/GameInfoTable'
import GameInfoSubsetSelector from '@/components/game-info-subset-selector/GameInfoSubsetSelector'
import GameInfoComments from '@/components/game-info-comments/GameInfoComments'
import GameAiExport from '@/components/game-ai-export/GameAiExport'
import { raAiSource } from '@/utils/aiExport'

/**
 * An RA game's page. While the game loads it shows the page's own skeleton
 * (not a full-screen loader); the subset tabs hold their place until they
 * are known, and every picture holds its shape until it has loaded.
 */
export default function GameInfo() {
  const { gameId } = useParams()
  const { T } = useLanguage()
  const { game, parentId, parentIcon, subsets, subsetsLoading, missing, error, retry } = useGameInfo(
    typeof gameId === 'string' ? gameId : null,
  )

  if (missing) notFound()

  if (error) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center text-text-main gap-3 p-6 text-center">
        <p role="alert" className="text-danger text-lg">{T.gameInfoPage.loadError}</p>
        <Button variant="secondary" size="sm" onClick={retry}>
          {T.gameInfoPage.retry}
        </Button>
      </div>
    )
  }

  if (!game) return <GameInfoSkeleton followLayout ratio={raBoxRatio(null)} />

  const showSelector = subsetsLoading || subsets.length > 0 || parentId !== null
  const heroImage = game.ImageTitle ?? game.ImageIngame ?? null

  return (
    <main className="flex-1 flex flex-col items-center text-text-main relative">
      <GameInfoHeroBackground imagePath={heroImage} />
      <div className={GAME_COLUMN}>
        <GameInfoHeader gameData={game} linkMissables actions={(game.NumAchievements ?? 0) > 0 && <GameAiExport getSource={() => raAiSource(game)} />}>
          {showSelector && (
            <GameInfoSubsetSelector
              currentId={game.ID!}
              parentId={parentId !== game.ID ? parentId : null}
              parentIcon={parentIcon}
              subsets={subsets}
              isLoading={subsetsLoading}
            />
          )}
        </GameInfoHeader>
        <GameInfoTable gameData={game} />
        {game.ID && <GameInfoComments gameId={game.ID} />}
      </div>
    </main>
  )
}
