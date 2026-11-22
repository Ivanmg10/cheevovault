import type { ReactNode } from 'react'
import Facts from '@/components/ui/Facts'
import FeedGameCardPlaytime from '@/components/feed-game-card/feed-game-card-playtime/FeedGameCardPlaytime'

/** One small line of a game card under its bar (points, last played, finished), with its play time after it when there is one. */
export default function GameCardLine({ children, minutes }: { children?: ReactNode; minutes?: number | null }) {
  if (!minutes) return <span className="text-xs text-text-secondary mt-1">{children}</span>
  return (
    <span className="text-xs text-text-secondary mt-1 flex flex-wrap items-center">
      <Facts items={[children, <FeedGameCardPlaytime key="h" minutes={minutes} />]} />
    </span>
  )
}
