import type { Metadata } from 'next'
import { serverLanguage } from '@/lib/serverLanguage'
import { loadMessages } from '@/translations/load'
import CollectionPage from '@/components/collection-page/CollectionPage'

// Private to its player: nothing for a search engine, and the proxy already needs a session. The title is in the
// reader's language (this group is dynamic already, it reads the session).
export async function generateMetadata(): Promise<Metadata> {
  const T = await loadMessages((await serverLanguage()) ?? 'en')
  return { title: T.collectionPage.title, robots: { index: false, follow: false } }
}

/** `/coleccion`: the player's own collection of games at 100 %. */
export default function Coleccion() {
  return (
    <div className="flex-1 min-h-0 bg-bg-main text-text-main">
      <CollectionPage />
    </div>
  )
}
