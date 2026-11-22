import { NextResponse } from 'next/server'
import { ImageResponse } from 'next/og'
import { requireSession } from '@/lib/apiAuth'
import { loadArt, loadFonts, displayStack, fontStack } from '@/lib/wrapShareAssets'
import WrapShareImage, { SHARE_SIZE } from '@/lib/wrapShareImage'
import { readWrapSnapshot } from '@/lib/wrapStore'
import { loadMessages } from '@/translations/load'
import { isTimeZone } from '@/utils/dates'
import { isLang, type Lang } from '@/utils/languages'
import { wrapYear } from '@/utils/wrap'
import { parsePicks, withoutXbox } from '@/utils/wrapShare'
import { artsOf, buildShareContent, textOf } from '@/utils/wrapShareContent'
import { buildWrapView } from '@/utils/wrapView'

/**
 * The share image of the signed-in player's own wrap (#172, docs/wrap-plan.md → The share image): a 1080 x 1920 PNG of what
 * they picked (`picks`, from a closed list: unknown values are dropped, none left means the defaults). It reads the session's
 * own snapshot and nothing else, so only the owner can make it, and the snapshot holds nothing private. The days (streak) are
 * counted in the zone the browser sent (`tz`), with the page's own utils; every figure is the server's, never the client's.
 * Fonts and covers that fail to load are left out and the image is drawn all the same. Private, short-lived.
 */
export async function GET(req: Request, { params }: { params: Promise<{ year: string }> }) {
  const auth = await requireSession({ error: 'unauthorized', retryable: false })
  if (!auth.ok) return auth.response

  const year = Number((await params).year)
  if (!Number.isInteger(year) || !wrapYear(year)) return NextResponse.json({ error: 'invalid-year', retryable: false }, { status: 400 })

  const query = new URL(req.url).searchParams
  const tz = query.get('tz')
  if (tz !== null && !isTimeZone(tz)) return NextResponse.json({ error: 'invalid-tz', retryable: false }, { status: 400 })
  const asked = query.get('lang')
  const lang: Lang = isLang(asked) ? asked : 'en'
  const picks = parsePicks(query.get('picks'))

  try {
    const stored = await readWrapSnapshot(Number(auth.id), year)
    if (!stored) return NextResponse.json({ error: 'wrap-not-ready', retryable: false }, { status: 404 })

    const view = buildWrapView(withoutXbox(stored.data), tz ?? 'UTC')
    const content = buildShareContent(view, picks, await loadMessages(lang), lang, auth.user.name)
    const [fonts, arts] = await Promise.all([loadFonts(lang, textOf(content)), loadArt(artsOf(content))])
    // Drawn here, not streamed: a failure while drawing is a 500 below, never a broken image.
    const png = await new ImageResponse(<WrapShareImage content={content} arts={arts} fonts={{ body: fontStack(lang), display: displayStack(lang) }} />, { ...SHARE_SIZE, fonts }).arrayBuffer()
    return new NextResponse(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=300', Vary: 'Cookie' } })
  } catch (err) {
    console.error('[wrap share]', err)
    return NextResponse.json({ error: 'upstream', retryable: true }, { status: 500 })
  }
}
