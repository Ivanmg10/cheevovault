'use client'

import Button from '@/components/ui/Button'
import { useLanguage } from '@/context/LanguageContext'
import type { WrapScreen } from '@/utils/wrapStory'
import type { WrapView } from '@/utils/wrapView'
import WrapArchetype from '@/components/wrap-page/wrap-archetype/WrapArchetype'
import WrapChapter from '@/components/wrap-page/wrap-chapter/WrapChapter'
import WrapEnd from '@/components/wrap-page/wrap-end/WrapEnd'
import WrapEnds from '@/components/wrap-page/wrap-ends/WrapEnds'
import WrapGameOfYear from '@/components/wrap-page/wrap-game-of-year/WrapGameOfYear'
import WrapHours from '@/components/wrap-page/wrap-hours/WrapHours'
import WrapMonths from '@/components/wrap-page/wrap-months/WrapMonths'
import WrapPageHero from '@/components/wrap-page/wrap-page-hero/WrapPageHero'
import WrapPlace from '@/components/wrap-page/wrap-place/WrapPlace'
import WrapPlayed from '@/components/wrap-page/wrap-played/WrapPlayed'
import WrapPoints from '@/components/wrap-page/wrap-points/WrapPoints'
import WrapPsnConsoles from '@/components/wrap-page/wrap-psn-consoles/WrapPsnConsoles'
import WrapPsnGrades from '@/components/wrap-page/wrap-psn-grades/WrapPsnGrades'
import WrapRaConsoles from '@/components/wrap-page/wrap-ra-consoles/WrapRaConsoles'
import WrapRaModes from '@/components/wrap-page/wrap-ra-modes/WrapRaModes'
import WrapRaRatio from '@/components/wrap-page/wrap-ra-ratio/WrapRaRatio'
import WrapRaTop from '@/components/wrap-page/wrap-ra-top/WrapRaTop'
import WrapRaValuable from '@/components/wrap-page/wrap-ra-valuable/WrapRaValuable'
import WrapRareList from '@/components/wrap-page/wrap-rare-list/WrapRareList'
import WrapRarest from '@/components/wrap-page/wrap-rarest/WrapRarest'
import WrapSteamFigures from '@/components/wrap-page/wrap-steam-figures/WrapSteamFigures'
import WrapStreak from '@/components/wrap-page/wrap-streak/WrapStreak'
import WrapXbox from '@/components/wrap-page/wrap-xbox/WrapXbox'
import WrapYearSplit from '@/components/wrap-page/wrap-year-split/WrapYearSplit'
import WrapYearTotal from '@/components/wrap-page/wrap-year-total/WrapYearTotal'
import WrapFinished from '@/components/wrap-page/wrap-finished/WrapFinished'
import WrapShareButton from '@/components/wrap-share/wrap-share-button/WrapShareButton'
import WrapStoryFinished from '../wrap-story-finished/WrapStoryFinished'

/**
 * One screen of the story: the page's own block for it, drawn alone (the story's context makes a block skip its card). Nothing
 * here is a second drawing of a figure. The intro is the page's top and the end the page's end, with the way out under it:
 * "Share your year" (the primary one, opening the share dialog) beside "See your whole year". Which screens exist, and that each has data,
 * was decided by `storyScreens`; a screen asked for without its platform's block draws nothing.
 */
export default function WrapStoryScreen({ screen, view, onSeeAll }: { screen: WrapScreen; view: WrapView; onSeeAll: () => void }) {
  const { T } = useLanguage()
  const { snapshot } = view
  const { source } = screen

  switch (screen.id) {
    case 'intro':
      return (
        <>
          <WrapPageHero view={view} />
          <p className="enter-rise [--i:4] mt-6 text-sm text-text-secondary">{T.wrap.story.hint}</p>
        </>
      )
    case 'total': return <WrapYearTotal view={view} />
    case 'split': return <WrapYearSplit view={view} />
    case 'goty-achievements': return <WrapGameOfYear view={view} by="achievements" />
    case 'goty-hours': return <WrapGameOfYear view={view} by="hours" />
    case 'finished': return <WrapStoryFinished view={view} />
    case 'months': return <WrapMonths view={view} />
    case 'streak': return <WrapStreak view={view} />
    case 'hours': return <WrapHours view={view} />
    case 'ends': return <WrapEnds view={view} />
    case 'rarest': return <WrapRarest view={view} />
    case 'chapter': return source && screen.chapter ? <WrapChapter view={view} source={source} n={screen.chapter.n} total={screen.chapter.total} unlocks={snapshot[source]?.unlocks ?? 0} /> : null
    case 'platform-finished': return source ? <WrapFinished view={view} source={source} /> : null
    case 'ra-top': return <WrapRaTop view={view} />
    case 'ra-modes': return snapshot.ra ? <WrapRaModes ra={snapshot.ra} /> : null
    case 'ra-valuable': return snapshot.ra ? <WrapRaValuable ra={snapshot.ra} /> : null
    case 'ra-ratio': return snapshot.ra ? <WrapRaRatio ra={snapshot.ra} /> : null
    case 'ra-consoles': return snapshot.ra ? <WrapRaConsoles ra={snapshot.ra} /> : null
    case 'played': return source ? <WrapPlayed view={view} source={source} /> : null
    case 'steam-figures': return snapshot.steam ? <WrapSteamFigures steam={snapshot.steam} /> : null
    case 'steam-rare': return snapshot.steam ? <WrapRareList source="steam" rarest={snapshot.steam.rarest} /> : null
    case 'psn-grades': return snapshot.psn ? <WrapPsnGrades psn={snapshot.psn} /> : null
    case 'psn-consoles': return snapshot.psn ? <WrapPsnConsoles psn={snapshot.psn} /> : null
    case 'xbox': return snapshot.xbox ? <WrapXbox xbox={snapshot.xbox} /> : null
    case 'place': return <WrapPlace view={view} />
    case 'points': return <WrapPoints view={view} />
    case 'archetype': return <WrapArchetype view={view} />
    case 'end':
      return (
        <WrapEnd view={view}>
          <WrapShareButton view={view} />
          <Button variant="secondary" onClick={onSeeAll}>{T.wrap.story.seeAll}</Button>
        </WrapEnd>
      )
  }
}
