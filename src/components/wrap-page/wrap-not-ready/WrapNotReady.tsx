'use client'

import { IconGift } from '@tabler/icons-react'
import EmptyState from '@/components/empty-state/EmptyState'
import Button from '@/components/ui/Button'
import Notice from '@/components/ui/Notice'
import { useLanguage } from '@/context/LanguageContext'
import { useWrapBuild } from '@/hooks/useWrapBuild'
import { wrapError } from '@/utils/apiErrors'

/**
 * Before the snapshot exists: it says so. While the preview is on (`WRAP_PREVIEW`) the player may build it now with the
 * data up to today, and the page reads it again (`onBuilt`); a failure is said next to the button, in words.
 */
export default function WrapNotReady({ year, preview, onBuilt }: { year: number; preview: boolean; onBuilt: () => void }) {
  const { T } = useLanguage()
  const { build, building, error } = useWrapBuild(year)

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 px-4 py-8">
      <EmptyState icon={<IconGift className="w-7 h-7" />} title={T.wrap.notReady} subtitle={T.wrap.notReadyHint} />
      {preview && (
        <div className="flex flex-col items-center gap-3 max-w-sm text-center">
          <Button loading={building} onClick={async () => { if (await build()) onBuilt() }}>{T.wrap.preview.build}</Button>
          <p className="text-sm text-text-secondary">{T.wrap.preview.hint}</p>
          {error && <Notice tone="danger">{wrapError(error, T)}</Notice>}
        </div>
      )}
    </div>
  )
}
