import CoverReel from '@/components/cover-reel/CoverReel'

/** Covers per row: fewer are dealt again, so a row is never short of a screen. */
const ROW = 8

/** `covers` dealt into two rows of `ROW`, repeating when there are fewer. Empty when there are none. */
export function reelRows(covers: string[]): [string[], string[]] {
  if (covers.length === 0) return [[], []]
  const dealt = Array.from({ length: ROW * 2 }, (_, i) => covers[i % covers.length])
  return [dealt.slice(0, ROW), dealt.slice(ROW)]
}

/**
 * A story screen's backdrop: the player's own covers going by in two rows, opposite ways, as the landing's closing band
 * (`CoverReel`), tinted in the year's colours under scan lines and fading into the stage. Still under reduced motion. Decoration.
 */
export default function WrapStoryReel({ covers }: { covers: string[] }) {
  const [top, bottom] = reelRows(covers)
  if (top.length === 0) return null
  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none enter-rise [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]">
      <div className="absolute inset-0 flex flex-col justify-center gap-5 sm:gap-7 opacity-45">
        <CoverReel covers={top} />
        <CoverReel covers={bottom} back />
      </div>
      <div className="absolute inset-0 bg-wrap-gradient mix-blend-color opacity-40" />
      <div className="scanlines absolute inset-0" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(var(--bg-main)/0.9),rgb(var(--bg-main)/0.6)_45%,rgb(var(--bg-main)/0.25))]" />
    </div>
  )
}
