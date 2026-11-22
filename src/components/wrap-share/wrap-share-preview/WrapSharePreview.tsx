'use client'

import Image from 'next/image'
import ErrorRetry from '@/components/ui/ErrorRetry'
import { Skeleton } from '@/components/ui/Skeleton'
import { useLanguage } from '@/context/LanguageContext'

/**
 * The image as the route draws it, small, in the 9:16 of the real one. The box holds its room from the first frame; a skeleton
 * stands in until the picture is in (it takes a few seconds: the route loads the covers), and a failed one says so, with its retry.
 */
export default function WrapSharePreview({ url, state, onLoad, onError, onRetry }: { url: string; state: 'loading' | 'ready' | 'error'; onLoad: () => void; onError: () => void; onRetry: () => void }) {
  const { T } = useLanguage()
  return (
    <div className="flex flex-col gap-3 w-40 sm:w-full mx-auto">
      <div className="relative aspect-[9/16] overflow-hidden rounded-tile bg-bg-main ring-1 ring-ink/10" aria-busy={state === 'loading'}>
        {state === 'loading' && <Skeleton radius="none" className="absolute inset-0" />}
        {state !== 'error' && (
          // The address is the route's, so the picture is never optimized or resized by the site.
          <Image key={url} src={url} alt={T.wrap.share.previewAlt} width={1080} height={1920} unoptimized onLoad={onLoad} onError={onError} className={`size-full object-cover transition-opacity duration-(--motion-open) ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`} />
        )}
      </div>
      {state === 'error' && <ErrorRetry message={T.wrap.share.errors.preview} retryLabel={T.wrap.retry} onRetry={onRetry} />}
    </div>
  )
}
