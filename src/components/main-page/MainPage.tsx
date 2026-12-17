'use client'

import { useId, useState } from 'react'
import { useAuthSession } from '@/hooks/useAuthSession'
import { useSessionRecovery } from '@/hooks/useSessionRecovery'

import MainPageSkeleton from './main-page-skeleton/MainPageSkeleton'
import MainPagePinnedGames from './main-page-pinned-games/MainPagePinnedGames'
import MainPageProfile from './main-page-profile/MainPageProfile'
import ConnectAccounts from '@/components/connect-accounts/ConnectAccounts'
import MainPageWithoutRa from './main-page-without-ra/MainPageWithoutRa'
import MainPageCharts from './main-page-charts/MainPageCharts'
import WrapEntryBanner from '@/components/wrap-entry/wrap-entry-banner/WrapEntryBanner'
import RaKeyInvalidNotice from '@/components/ra-key-invalid-notice/RaKeyInvalidNotice'
import RecentlyPlayedFeed from '@/components/recently-played-feed/RecentlyPlayedFeed'
import { useMainView } from '@/context/MainViewContext'
import { useSubject } from '@/context/SubjectContext'
import { useRaLinked } from '@/hooks/useRaLinked'
import { canUseXbox } from '@/utils/xboxAccess'
import { homeFit } from '@/lib/homeFit'
import { useHomeLayout } from '@/hooks/useHomeLayout'
import MainPagePortada from '@/components/main-page/main-page-portada/MainPagePortada'
import MainPagePortadaSide from '@/components/main-page/main-page-portada-side/MainPagePortadaSide'
import MainPageProfileFold from '@/components/main-page/main-page-profile-fold/MainPageProfileFold'

export default function MainPage() {
  const { status, data: session } = useAuthSession()
  const raLinked = useRaLinked()
  useSessionRecovery(status === 'unauthenticated')

  // Only the first read, while there is no session yet. update() (RaUserRefresher
  // calls it on every visit) sets the status back to 'loading' for a moment with
  // the session still in hand; swapping the page for the skeleton then made it
  // jump down and back up. Signed out here means the session read failed (the server
  // rendered the home with one). Hold the skeleton while useSessionRecovery asks
  // again so the home never shows zeros (#239).
  if ((status === 'loading' && !session) || status === 'unauthenticated')
    return <MainPageSkeleton />

  if (status === 'authenticated' && !raLinked) {
    // Steam, PSN or Xbox alone is enough for a main page; no account at all gets the connect prompt.
    const xbox = Boolean(session?.user?.xboxxuid) && canUseXbox(session?.user?.admin)
    return session?.user?.steamid || session?.user?.psnaccountid || xbox ? <MainPageWithoutRa /> : <ConnectAccounts />
  }

  return (
    <main ref={homeFit} className="home-fit flex flex-col min-h-full text-text-main">
      <RaKeyInvalidNotice />
      <WrapEntryBanner />
      <MainPageBody />
    </main>
  )
}

/**
 * The page itself: profile column, recently played (or pinned games) and the
 * stats below. Shared with another user's public page, which wraps it in
 * that user's data (see SubjectProviders); there it never shows the viewer's pins.
 */
export function MainPageBody() {
  const { view } = useMainView()
  const visitor = useSubject() !== null
  const [layout] = useHomeLayout()
  // On a phone (#134) or a screen held sideways below lg (#115) your profile starts folded to one line, so your games come first; elsewhere it is always open.
  const [profileOpen, setProfileOpen] = useState(false)
  const sideId = useId()
  const folded = !visitor && !profileOpen

  return (
    <>
      {/* The "cover" layout: the game played last, in big, before the usual home. Never on someone else's page. */}
      {layout === 'cover' && !visitor && <MainPagePortada />}
      <div className="home-fit-top flex-1 min-h-0 grid grid-cols-1 items-stretch lg:grid-cols-[2fr_1fr]">
        {!visitor && <MainPageProfileFold open={profileOpen} onToggle={() => setProfileOpen((o) => !o)} controls={sideId} />}
        {/* Profile first in DOM → top on mobile (folded on a phone until opened); placed col-2 on desktop */}
        <div id={sideId} className={`home-fit-side min-h-0 min-w-0 flex flex-col lg:col-start-2 lg:row-start-1 ${folded ? 'max-sm:hidden max-lg:short:hidden' : ''}`}>
          {/* The cover puts your level, streak and last achievements here; the classic home, the platform profiles. */}
          {layout === 'cover' && !visitor ? <MainPagePortadaSide /> : <MainPageProfile />}
        </div>
        {/* Left column: either pinned games or recently played */}
        <div className="home-fit-main flex flex-col min-h-0 min-w-0 lg:col-start-1 lg:row-start-1">
          {view === 'pinned' && !visitor ? (
            <MainPagePinnedGames />
          ) : (
            <div className="m-3 bg-bg-card rounded-tile p-4 flex flex-col flex-1 min-h-0">
              <RecentlyPlayedFeed skipLatest={layout === 'cover' && !visitor} />
            </div>
          )}
        </div>
      </div>

      <MainPageCharts />
    </>
  )
}
