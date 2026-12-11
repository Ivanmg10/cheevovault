'use client'

import PlatformLogo from '@/components/platform-logo/PlatformLogo'
import WelcomeCurtain, { type CurtainNode } from '@/components/welcome-curtain/WelcomeCurtain'
import { PLATFORM_VAR } from '@/components/wrap-page/wrapStyles'
import { useLanguage } from '@/context/LanguageContext'
import type { Translations } from '@/translations/en'
import { PLATFORM_NAME } from '@/utils/gameRef'
import { hexTriplet, type WrapYear } from '@/utils/wrap'
import { type WrapActId, type WrapScreen } from '@/utils/wrapStory'

const GROUND = 'rgb(var(--bg-card))'

/** One end of the curtain: a platform's chapter wears its logo and colour, any other screen its act's number over the year's pair. */
function nodeOf(screen: WrapScreen, T: Translations, year: WrapYear, actNumber: number): CurtainNode {
  const { source } = screen
  if (source) {
    const hue = PLATFORM_VAR[source]
    return {
      label: PLATFORM_NAME[source],
      mark: <PlatformLogo source={source} size={30} />,
      sky: `linear-gradient(135deg, color-mix(in oklab, ${hue} 60%, ${GROUND}), color-mix(in oklab, ${hue} 28%, ${GROUND}))`,
    }
  }
  return {
    label: T.wrap.acts[screen.act],
    mark: <span className="font-display italic font-extrabold text-2xl">{actNumber}</span>,
    sky: `linear-gradient(135deg, color-mix(in oklab, ${year.a} 45%, ${GROUND}), color-mix(in oklab, ${year.b} 45%, ${GROUND}))`,
  }
}

/**
 * The welcome's curtain between the story's acts and between a chapter's platforms, with the same timings (2.2 s), dressed in the
 * year: the panel in its ink, each end a platform's logo and colour or the act's number over the year's pair. Decorative.
 * `acts` are the acts the story has, in order, so the number is the one the bar shows.
 */
export default function WrapStoryCurtain({ from, to, direction, year, acts }: { from: WrapScreen; to: WrapScreen; direction: 'forward' | 'back'; year: WrapYear; acts: WrapActId[] }) {
  const { T } = useLanguage()
  const number = (s: WrapScreen) => acts.indexOf(s.act) + 1
  const target = nodeOf(to, T, year, number(to))
  return <WelcomeCurtain from={nodeOf(from, T, year, number(from))} to={target} word={target.label} direction={direction} accent={hexTriplet(year.inkDark)} />
}
