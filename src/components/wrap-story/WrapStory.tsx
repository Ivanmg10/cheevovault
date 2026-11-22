'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { useGameCardStyle } from '@/hooks/useGameCardStyle'
import { useImageTint } from '@/hooks/useImageTint'
import { useStoryFit } from '@/hooks/useStoryFit'
import { useStoryInput } from '@/hooks/useStoryInput'
import { useWrapSeen } from '@/hooks/useWrapSeen'
import { useWrapStory } from '@/hooks/useWrapStory'
import type { WrapSnapshot } from '@/types/wrap'
import { PLATFORM_NAME } from '@/utils/gameRef'
import type { WrapYear } from '@/utils/wrap'
import { storyActs, storyScreens } from '@/utils/wrapStory'
import { fill } from '@/utils/wrapText'
import { buildWrapView } from '@/utils/wrapView'
import { WrapStoryContext } from '@/components/wrap-page/wrap-block/WrapStoryContext'
import WrapStoryBar from './wrap-story-bar/WrapStoryBar'
import WrapStoryCurtain from './wrap-story-curtain/WrapStoryCurtain'
import WrapStoryHeader from './wrap-story-header/WrapStoryHeader'
import WrapStoryScreen from './wrap-story-screen/WrapStoryScreen'
import WrapStoryReel from './wrap-story-reel/WrapStoryReel'
import { screenLabel } from './wrapStoryLabels'
import { stageColor, tintArt } from './wrapStoryStage'
import styles from './WrapStory.module.css'

// While the story is open the root font size grows on big screens (as the welcome's does: a 2560 px screen showed it tiny) and
// steps down by `--wrap-fit` (useStoryFit) for a screen that does not fit, so everything in rem keeps its proportions. Never CSS `zoom`.
const SCALE =
  'html { font-size: calc(100% * var(--wrap-fit, 1)); } @media (min-width: 1536px) { html { font-size: calc(120% * var(--wrap-fit, 1)); } } @media (min-width: 2200px) { html { font-size: calc(140% * var(--wrap-fit, 1)); } }'

const ZONE = 'absolute inset-y-0 z-0 w-1/2 bg-transparent focus-ring'

/**
 * The wrap's story, full screen: the page's blocks one at a time, in the page's own order, from the same view model (a screen with
 * no data is skipped). Tap the right or left half, swipe, or use the arrows to move; Space and Enter go on; Escape and "Skip" leave.
 * Between acts the welcome's curtain passes; inside one a screen slides in from the side; with reduced motion it is a plain fade.
 * The stage takes the year's tint, a chapter's platform colour or the game of the year's own.
 *
 * It tells the server the story was seen when the player reaches the end or leaves it early, never on a `replay` (the page's
 * "watch the story again"). `onClose` hands the screen back to the page.
 */
export default function WrapStory({ snapshot, year, replay, onClose }: { snapshot: WrapSnapshot; year: WrapYear; replay: boolean; onClose: () => void }) {
  const { T, lang } = useLanguage()
  const view = useMemo(() => buildWrapView(snapshot), [snapshot])
  const screens = useMemo(() => storyScreens(view), [view])
  const acts = useMemo(() => storyActs(screens), [screens])
  const story = useWrapStory(screens)
  const markSeen = useWrapSeen(snapshot.year)
  const rootRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const { screen } = story
  const [cardStyle] = useGameCardStyle()
  const art = tintArt(screen, { byAchievements: view.byAchievements?.game.art ?? null, byHours: view.byHours?.game.art ?? null })
  const tint = useImageTint(cardStyle === 'flat' ? null : art)
  useStoryFit(stageRef, screen.key)

  const leave = () => {
    if (!replay) void markSeen()
    onClose()
  }
  const input = useStoryInput({ next: story.next, prev: story.prev, skip: leave })
  const tap = (move: () => void) => () => {
    if (!input.wasSwipe()) move()
  }

  useEffect(() => rootRef.current?.focus({ preventScroll: true }), [])
  useEffect(() => {
    if (story.atEnd && !replay) void markSeen()
  }, [story.atEnd, replay, markSeen])

  const word = screen.source ? PLATFORM_NAME[screen.source] : T.wrap.acts[screen.act]
  const announce = `${fill(T.wrap.story.position, { n: story.index + 1, total: screens.length })}. ${screenLabel(screen, view, T, lang)}`

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      aria-label={T.wrap.story.label}
      onPointerDown={input.onPointerDown}
      onPointerUp={input.onPointerUp}
      onPointerCancel={input.onPointerCancel}
      style={{ backgroundColor: stageColor(screen, tint) }}
      className="fixed inset-0 z-50 overflow-hidden text-text-main outline-none touch-pan-y select-none transition-colors duration-(--motion-open) motion-reduce:transition-none"
    >
      <style>{SCALE}</style>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 overflow-hidden pointer-events-none">
        <div className={`${styles.drift} whitespace-nowrap font-display italic font-extrabold leading-none pr-8 text-[clamp(8.75rem,24vw,26rem)] text-text-main/[0.05]`}>
          {word} {word}
        </div>
      </div>

      <WrapStoryHeader index={story.index} total={screens.length} onSkip={leave} />

      {screen.id === 'finished' && <WrapStoryReel key={screen.key} covers={view.finished.flatMap((g) => (g.art ? [g.art] : []))} />}
      <button type="button" tabIndex={-1} aria-label={T.wrap.story.prev} onClick={tap(story.prev)} className={`${ZONE} left-0 cursor-w-resize`} />
      <button type="button" tabIndex={-1} aria-label={T.wrap.story.next} onClick={tap(story.next)} className={`${ZONE} right-0 cursor-e-resize`} />

      <div
        ref={stageRef}
        className={`${styles.stage} absolute inset-0 z-10 flex flex-col overflow-y-auto overscroll-contain px-[clamp(1.125rem,4vw,4.5rem)] pt-[4.5rem] pb-[6.5rem] short:pt-12 short:pb-14`}
      >
        <div key={screen.key} className={`${story.direction === 'back' ? 'enter-slide-back' : 'enter-slide'} my-auto mx-auto w-full max-w-[90rem]`}>
          <WrapStoryContext.Provider value>
            <WrapStoryScreen screen={screen} view={view} onSeeAll={leave} />
          </WrapStoryContext.Provider>
        </div>
      </div>

      <WrapStoryBar acts={acts} current={screen.act} index={story.index} total={screens.length} onGo={story.goTo} onPrev={story.prev} onNext={story.next} />

      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      {story.transition && (
        <WrapStoryCurtain from={story.transition.from} to={story.transition.to} direction={story.transition.direction} year={year} acts={acts.map((a) => a.act)} />
      )}
    </section>
  )
}
