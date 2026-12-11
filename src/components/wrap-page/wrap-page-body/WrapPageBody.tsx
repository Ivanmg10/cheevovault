'use client'

import { useMemo, type ReactNode } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { buildWrapView } from '@/utils/wrapView'
import type { WrapSnapshot } from '@/types/wrap'
import WrapArchetype from '../wrap-archetype/WrapArchetype'
import WrapShareButton from '@/components/wrap-share/wrap-share-button/WrapShareButton'
import WrapEnd from '../wrap-end/WrapEnd'
import WrapEnds from '../wrap-ends/WrapEnds'
import WrapFinished from '../wrap-finished/WrapFinished'
import WrapGameOfYear from '../wrap-game-of-year/WrapGameOfYear'
import WrapHeat from '../wrap-heat/WrapHeat'
import WrapHours from '../wrap-hours/WrapHours'
import WrapMonths from '../wrap-months/WrapMonths'
import WrapPageAct from '../wrap-page-act/WrapPageAct'
import WrapPageHero from '../wrap-page-hero/WrapPageHero'
import WrapPreviewNotice from '../wrap-preview-notice/WrapPreviewNotice'
import WrapPlace from '../wrap-place/WrapPlace'
import WrapPlatform from '../wrap-platform/WrapPlatform'
import WrapPoints from '../wrap-points/WrapPoints'
import WrapRarest from '../wrap-rarest/WrapRarest'
import WrapStreak from '../wrap-streak/WrapStreak'
import WrapYearSplit from '../wrap-year-split/WrapYearSplit'
import WrapYearTotal from '../wrap-year-total/WrapYearTotal'
import { WRAP_PAGE } from '../wrapStyles'

/**
 * The wrap page for a snapshot: its top, then five acts (your year, your games, your pace, each platform, your place) and the
 * end. The figures that depend on the day or the hour are counted here, in the browser's zone (`buildWrapView`). A block with no
 * data is left out, an act with no blocks too, and the acts are numbered by those that are left. `onReplay` is the top's
 * "Watch the story again".
 */
export default function WrapPageBody({ snapshot, onReplay, onRebuilt }: { snapshot: WrapSnapshot; onReplay?: () => void; onRebuilt?: () => void }) {
  const { T } = useLanguage()
  // The browser's own zone: undefined means "this one" for every helper below.
  const view = useMemo(() => buildWrapView(snapshot), [snapshot])
  const { year, platforms } = view
  const streak = year.streak
  const bestDay = year.bestDay
  const chapters = platforms.filter((p) => (p === 'xbox' ? snapshot.xbox : snapshot[p]))

  const acts: [string, ReactNode[]][] = [
    [T.wrap.acts.year, [<WrapYearTotal key="total" view={view} />, platforms.length > 1 && <WrapYearSplit key="split" view={view} />]],
    [T.wrap.acts.games, [view.byAchievements && <WrapGameOfYear key="goty-a" view={view} by="achievements" />, view.byHours && <WrapGameOfYear key="goty-h" view={view} by="hours" />, view.finished.length > 0 && <WrapFinished key="finished" view={view} />]],
    [
      T.wrap.acts.rhythm,
      [
        bestDay && <WrapMonths key="months" view={view} wide={!streak} />,
        streak && <WrapStreak key="streak" view={view} wide={!bestDay} />,
        year.peakHour !== null && year.total >= 10 && <WrapHours key="hours" view={view} />,
        year.activeDays > 0 && <WrapHeat key="heat" view={view} />,
        year.first && <WrapEnds key="ends" view={view} />,
        snapshot.rarest.length > 0 && <WrapRarest key="rarest" view={view} />,
      ],
    ],
    [T.wrap.acts.platforms, chapters.map((p, i) => <WrapPlatform key={p} view={view} source={p} n={i + 1} total={chapters.length} />)],
    [T.wrap.acts.place, [view.comparisons.length > 0 && <WrapPlace key="place" view={view} />, snapshot.points.total > 0 && <WrapPoints key="points" view={view} />, <WrapArchetype key="archetype" view={view} />]],
  ]
  const shown = acts.map(([name, blocks]) => [name, blocks.filter(Boolean)] as const).filter(([, blocks]) => blocks.length > 0)

  return (
    <div className={WRAP_PAGE}>
      {snapshot.pass === 0 && <WrapPreviewNotice year={snapshot.year} builtAt={snapshot.builtAt} onRebuilt={onRebuilt} />}
      <WrapPageHero view={view} onReplay={onReplay} />
      {shown.map(([name, blocks], i) => (
        <WrapPageAct key={name} n={i + 1} name={name}>
          {blocks}
        </WrapPageAct>
      ))}
      <WrapEnd view={view}>
        <WrapShareButton view={view} />
      </WrapEnd>
    </div>
  )
}
