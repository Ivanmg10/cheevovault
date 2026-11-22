'use client'

import { useMemo } from 'react'
import { IconShare } from '@tabler/icons-react'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import Notice from '@/components/ui/Notice'
import { useLanguage } from '@/context/LanguageContext'
import { useWrapShare } from '@/hooks/useWrapShare'
import { availablePicks } from '@/utils/wrapShare'
import type { WrapView } from '@/utils/wrapView'
import WrapSharePicks from '../wrap-share-picks/WrapSharePicks'
import WrapSharePreview from '../wrap-share-preview/WrapSharePreview'

/**
 * "Your year in one image": the picks and a live preview of the image the route draws, then the file or the system's share
 * sheet (where the browser has one: otherwise there is no such button). Errors stay inside the dialog, next to the buttons.
 */
export default function WrapShareDialog({ view, isOpen, onClose }: { view: WrapView; isOpen: boolean; onClose: () => void }) {
  const { T } = useLanguage()
  const available = useMemo(() => availablePicks(view), [view])
  const share = useWrapShare(view.snapshot.year, available)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title={T.wrap.share.title}
      hint={T.wrap.share.hint}
      icon={<IconShare size={20} />}
      footer={
        <>
          {share.canShare && (
            <Button variant="quiet" loading={share.busy === 'share'} onClick={share.share}>
              {T.wrap.share.share}
            </Button>
          )}
          <Button loading={share.busy === 'download'} onClick={share.download}>
            {T.wrap.share.download}
          </Button>
        </>
      }
    >
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <WrapSharePicks available={available} picks={share.picks} onToggle={share.toggle} />
        <WrapSharePreview url={share.previewUrl} state={share.previewState} onLoad={share.onPreviewLoad} onError={share.onPreviewError} onRetry={share.retryPreview} />
      </div>
      {share.error && <Notice tone="danger">{T.wrap.share.errors[share.error]}</Notice>}
    </Modal>
  )
}
