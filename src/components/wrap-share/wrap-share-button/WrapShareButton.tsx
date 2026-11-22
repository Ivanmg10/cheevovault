'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import Button from '@/components/ui/Button'
import LazyWhenOpened from '@/components/lazy-when-opened/LazyWhenOpened'
import { useLanguage } from '@/context/LanguageContext'
import type { WrapView } from '@/utils/wrapView'

// Downloaded the first time it is opened, not with the page or the story.
const WrapShareDialog = dynamic(() => import('../wrap-share-dialog/WrapShareDialog'), { loading: () => null })

/** "Share your year": the primary way out of the wrap's end, opening the share dialog. */
export default function WrapShareButton({ view }: { view: WrapView }) {
  const { T } = useLanguage()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>{T.wrap.share.open}</Button>
      <LazyWhenOpened open={open}>
        <WrapShareDialog view={view} isOpen={open} onClose={() => setOpen(false)} />
      </LazyWhenOpened>
    </>
  )
}
