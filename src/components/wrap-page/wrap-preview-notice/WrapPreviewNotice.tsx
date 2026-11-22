'use client'

import Button from '@/components/ui/Button'
import Notice from '@/components/ui/Notice'
import { useLanguage } from '@/context/LanguageContext'
import { useWrapBuild } from '@/hooks/useWrapBuild'
import { wrapError } from '@/utils/apiErrors'
import { dayIn, formatDay } from '@/utils/dates'
import { fill } from '@/utils/wrapText'

/**
 * A wrap built as a preview says so at the top: whose data it holds up to (the day it was built, in the reader's
 * calendar), and that the real one comes on 24 December. With `onRebuilt` it can be made again with today's data.
 */
export default function WrapPreviewNotice({ year, builtAt, onRebuilt }: { year: number; builtAt: string; onRebuilt?: () => void }) {
  const { T, lang } = useLanguage()
  const { build, building, error } = useWrapBuild(year)
  return (
    <div className="flex flex-col gap-2">
      <Notice
        action={onRebuilt && (
          <Button variant="secondary" size="sm" loading={building} onClick={async () => { if (await build()) onRebuilt() }}>
            {T.wrap.preview.rebuild}
          </Button>
        )}
      >
        {fill(T.wrap.preview.notice, { date: formatDay(dayIn(Date.parse(builtAt)), lang) })}
      </Notice>
      {error && <Notice tone="danger">{wrapError(error, T)}</Notice>}
    </div>
  )
}
