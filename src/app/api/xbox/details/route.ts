import { NextRequest, NextResponse } from 'next/server'
import { requireXboxSession } from '@/lib/apiAuth'
import { findXboxGame, isTitleId, xboxFailure } from '@/lib/xboxClient'
import { igdbXboxArt, igdbXboxDetails } from '@/lib/igdbClient'
import { recordReleases } from '@/lib/gameRelease'
import { parseReleaseYear } from '@/utils/utils'
import { cachedJson } from '@/lib/httpCache'
import { TTL } from '@/lib/steamCache'
import { withXboxTelemetry } from '@/lib/xboxTelemetry'

/**
 * An Xbox game page's facts — summary, studios, genres, release date,
 * screenshots, a wide picture for the backdrop and the box art — from IGDB, since
 * Xbox's library gives none: ?id=1738914043. The
 * game is looked up in the user's library, so the title searched for is Xbox's,
 * not text from the request. 404 when IGDB is not set up or knows no match: the
 * page simply has no details.
 */
async function get(req: NextRequest) {
  const auth = await requireXboxSession(req)
  if (!auth.ok) return auth.response
  const { id: userId, xboxxuid } = auth.session

  const titleId = req.nextUrl.searchParams.get('id') ?? ''
  if (!isTitleId(titleId)) return NextResponse.json({ error: 'invalid-title' }, { status: 400 })

  let game
  try {
    game = await findXboxGame(xboxxuid, titleId, userId)
  } catch (err) {
    return xboxFailure(err, 'xbox/details')
  }
  if (!game) return NextResponse.json({ error: 'not-in-library' }, { status: 404 })

  try {
    const details = await igdbXboxDetails(game.title, game.consoleName)
    if (!details) return NextResponse.json({ error: 'no-details' }, { status: 404 })
    // The pictures are an extra: without them the page keeps the game's own tile.
    const art = await igdbXboxArt(game.title, game.consoleName).catch((err) => {
      console.error('[xbox/details] art', titleId, err)
      return null
    })
    // IGDB's date is in hand: keep its year for the collection page (best effort).
    await recordReleases('xbox', [{ gameId: game.id, year: parseReleaseYear(details.releaseDate) }])
    return cachedJson({ ...details, heroUrl: art?.heroUrl ?? null, coverUrl: art?.coverUrl ?? null }, TTL.schema)
  } catch (err) {
    console.error('[xbox/details]', titleId, err)
    return NextResponse.json({ error: 'details-unavailable' }, { status: 503 })
  }
}

export async function GET(req: NextRequest) {
  return withXboxTelemetry('xbox/details', () => get(req))
}
