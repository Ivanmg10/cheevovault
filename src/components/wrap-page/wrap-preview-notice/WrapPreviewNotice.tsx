'use client'

import Notice from '@/components/ui/Notice'
import { useLanguage } from '@/context/LanguageContext'
import { dayIn, formatDay } from '@/utils/dates'
import { fill } from '@/utils/wrapText'

/** A wrap built as a preview says so at the top: whose data it holds up to (the day it was built, in the reader's calendar), and that the real one comes on 24 December. */
export default function WrapPreviewNotice({ builtAt }: { builtAt: string }) {
  const { T, lang } = useLanguage()
  return <Notice>{fill(T.wrap.preview.notice, { date: formatDay(dayIn(Date.parse(builtAt)), lang) })}</Notice>
}
