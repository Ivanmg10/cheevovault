'use client'

import { useLanguage } from '@/context/LanguageContext'
import CollectionPageSkeleton from '@/components/collection-page/collection-page-skeleton/CollectionPageSkeleton'

export default function ColeccionLoading() {
  const { T } = useLanguage()
  return (
    <div className="flex-1 min-h-0 bg-bg-main text-text-main">
      <header className="sr-only">
        <h1>{T.collectionPage.title}</h1>
      </header>
      <CollectionPageSkeleton />
    </div>
  )
}
