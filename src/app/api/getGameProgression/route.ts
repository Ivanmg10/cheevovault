import { raUnavailable } from '@/lib/raFailure'
import { NextResponse, NextRequest, after } from "next/server";
import { withCache } from "@/lib/raCache";
import { cachedJson } from "@/lib/httpCache";
import { requireRaSession } from "@/lib/apiAuth";
import { getGameInfoAndUserProgress } from "@/lib/raClient";
import { recordPlaytime } from "@/lib/playtimeDays";
import { raPlaytimeMinutes } from "@/utils/raPlaytime";

const TTL = 10 * 60 * 1000;

export async function GET(request: NextRequest) {
  const auth = await requireRaSession(request);
  if (!auth.ok) return auth.response;
  const { id, rausername, raid } = auth.session;

  const gameId = request.nextUrl.searchParams.get("gameId");
  if (!gameId || !/^\d+$/.test(gameId)) {
    return NextResponse.json({ message: "Invalid gameId" }, { status: 400 });
  }

  try {
    const data = await withCache(
      `gameProgression_v3:${id}:${gameId}`,
      TTL,
      () => getGameInfoAndUserProgress(rausername, raid, gameId),
      (d) => d !== null && typeof d === 'object' && 'ID' in d,
      { refreshable: true },
    );

    if (!data || typeof data !== 'object' || !('ID' in data)) {
      return NextResponse.json({ message: "Game not found" }, { status: 404 });
    }
    // The session user's own progress: keep its hours per day (#227). After the answer, best effort.
    const minutes = raPlaytimeMinutes((data as { UserTotalPlaytime?: unknown }).UserTotalPlaytime);
    if (minutes !== null) after(() => recordPlaytime(id, 'ra', [{ gameKey: gameId, minutes }]));
    return cachedJson(data, TTL);
  } catch (err) {
    // RA answers a game it does not have with a 200 and no game in it (no ID): asking again will not
    // make it exist, so it is the "game not found" page, not a 503 the client retries (#129).
    if ((err as { code?: string })?.code === 'RA_VALIDATION_FAILED') {
      return NextResponse.json({ error: 'not-found' }, { status: 404 });
    }
    return raUnavailable(err)
  }
}
