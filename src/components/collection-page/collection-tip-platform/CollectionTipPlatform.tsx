import type { GameSource } from '@/types/game'
import { PLATFORM_NAME } from '@/utils/gameRef'
import PlatformLogo from '@/components/platform-logo/PlatformLogo'

/** A platform's logo and name, in a tooltip. */
export default function CollectionTipPlatform({ source }: { source: GameSource }) {
  return (
    <span className="flex items-center gap-1.5 text-text-secondary">
      <PlatformLogo source={source} size={12} />
      {PLATFORM_NAME[source]}
    </span>
  )
}
