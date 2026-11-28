# Steam

Moved out of `CLAUDE.md` on 2026-11-07 (#124). Sign-up, sign-in and linking through Steam's OpenID:
`../accounts.md`. How Steam fails: `README.md` here. The key is the app's (`STEAM_API_KEY`).

## Reading Steam (from the performance rules)

- **Steam's owned list is read through `loadOwnedGames`** (`src/lib/steamProgress.ts`, 5 min,
  shared): never call `getOwnedGames` from a route. A home page used to download it five times
  (2026-10-22). `scoreRefresh` keeps its own cache on purpose. "Recently played" is built from
  its last-played dates (`lastPlayedOf`, below), not from `GetRecentlyPlayedGames` alone (two weeks only).
- **Steam library counts come in batches** (`fetchBatchCounts`, `GetTopAchievementsForGames`, 100
  games a call; 192 in 0.6 s measured 2026-10-22): only finished games are read one by one, for
  the date they were finished. The batch also answers for achievements Steam keeps private, so it
  is trusted only after one per-game read agrees they are public (`batchCountsFor`). Keep that probe.
- **Every Steam unlock read is kept** in `steam_unlocks` (`migrations/042_steam_unlocks.sql`,
  applied to pre and production 2026-10-22; any other database needs it, though without it they
  only log and nothing fails): `fetchPlayerAchievements` records them, so the score refresh (every played game)
  fills it. The streak and activity read the `maxGames` played last live and the rest of the
  window from the table, only for games the owned list still shows (a private profile shows none).
  Unlinking Steam (user or admin) deletes the rows, and the kept hours (`steam_playtime`) with them;
  `/privacy` says both are kept until then.
- **"Now playing"** for the people you follow: `../social.md` → Presence.
- **Steam sends `rtime_last_played` only for the API key's owner** (#113): data read with the app's own
  credential hides per-account differences, so check a second, ordinary account before trusting it.

## Last played — our own date (#113, 2026-11-07)

Valve stopped sending a game's last-played date to anyone but the key's owner (late 2023, undocumented);
`playtime_forever` and `playtime_2weeks` still come for everyone. So every reader of a Steam date goes through
**`lastPlayedOf(game, now)`** (`src/utils/steamMappers.ts`), never `rtime_last_played` directly:

1. **Steam's `rtime_last_played`** when it is there (the key's owner): exact, and used as it is.
2. Otherwise the newest of **`last_played_at`**, set by `withLastPlayed` (`src/lib/steamProgress.ts`) inside
   `loadOwnedGames` and the score refresh's owned read, from:
   - **the newest kept unlock** of the game (`steam_unlocks`, `latestUnlocks`): exact;
   - **the last rise in its hours** seen (`steam_playtime`, `migrations/045`, `observePlaytime`): a game first
     seen is kept undated; more minutes than last time date it at that read when Steam counts minutes in the
     last two weeks, else two weeks before it (it cannot have been later). Reads happen every five minutes
     while someone looks at the profile and daily from the score cron, so the date is that close.
3. **Minutes in the last two weeks** (`playtime_2weeks > 0`, or the game in `GetRecentlyPlayedGames`, which
   `/api/steam/recentlyPlayed` folds into the owned list): no time, so the **start of the window**, now − 14
   days. Never later than the truth; sorts after anything dated inside the two weeks, before anything older.

None of these invents a day for the streak, the heatmap or the counters: those count unlocks (with their own
dates), and a date only chooses which games' unlocks are read. A game with no achievements played before
`steam_playtime` started stays undated and sorts last. Without migration 045 the hours are not kept (each read
logs it) and steps 1, 2 (unlocks) and 3 still work.

**Hours per day (#208, `migrations/050`, `playtime_days`, `src/lib/playtimeDays.ts`).** Every read of the owned list
(`withLastPlayed`, for every game, the API key owner's too) also calls `recordPlaytime`: one row per game and UTC day on which the game's `playtime_forever` rose (the
total seen that day; the last read of the day wins). A game's first row is its baseline, so hours from before the
tracking began are never attributed to a day; fewer minutes than the last row (a refund, a family share) write
nothing. A rise is dated by when the app read it, not when it was played. At most 20,000 rows per person; unlinking
Steam deletes them (`forgetUnlocks`) and the user's deletion cascades. No new Steam call. The reader is
`minutesInRange` (`src/utils/playtime.ts`) over `loadPlaytimeRows`. The collection page's hours chart (2026-11-28) reads a game's hours **at its 100 %** from the latest row on or before the completion day (`GET /api/collection/hours`, `hoursAtFinish`); a game finished before its first row is unknown, never given the lifetime total.

The game page's "last played" fact shows **only step 1** (`lastPlayedBySteam` on `SteamGameProgress`, owned list
`steamOwned4:`, #167): steps 2 and 3 are good for sorting, not a date to show as "played on". Everyone else sees the
last achievement, which every game page shows.

What changed with it: the counts cache is keyed by `playtime_forever` (`steamProgress3:`), not the date, and a
game with minutes in the last two weeks gets the one-hour TTL; the score refresh's `changeKey` is
`playtime_forever:rtime_last_played` (it was the date alone, `''` for everyone but the owner, so their games
were never read again). The derived date is left out of the key on purpose: its two-week part moves every read,
its unlock part is written by the refresh's own read (one useless re-read each), and a rise in hours already
moves the minutes.

## Release year (#171, `migrations/053`)

- Steam's Web API has no release date, so the **store's `appdetails`** gives it: `getAppDetails(appId, 'english',
  'release_date')` (`https://store.steampowered.com/api/appdetails?appids=<id>&l=english&filters=release_date`, no
  key, through `fetchSteam` so it has the 8 s deadline and counts as Steam traffic). `release_date.date` is localised text
  ("15 Jan, 2014", "Q4 2020", "Coming soon"); `parseReleaseYear` keeps the year and returns null for no date.
- **The bound:** the score pass's Steam step (`recordSteamReleases`, run in `refreshSource` after the games are written) asks about **at most 10 games per
  pass** (`STEAM_LOOKUPS_PER_PASS`), one at a time, only games with earned achievements, finished ones first, that
  have no `game_release` row. The year is kept forever (one row per game, shared by every player). A failure
  leaves no row (asked again next pass; a 429 ends the step); "no date" and a delisted app (`success: false`) store a
  NULL year and are asked again only after 90 days (`UNKNOWN_RECHECK_DAYS`). A library of 500 games fills in about 50 passes.
- `score_games.rarest` for Steam is the lowest **global percentage** among the unlocked achievements (the same
  `loadGlobalPct` the score already reads: no new call); a game whose percentages Steam does not give stores -1.

## Pictures (#203, measured 2026-11-20)

`steamAssetUrl` (`src/lib/steamAssets.ts`) builds the CDN's fixed paths. Despite its name, `library_600x900.jpg` is
**300×450**; `library_600x900_2x.jpg` is the real 600×900 (`cover2x`). The game page's cover asks for the `_2x`
first, then the plain one, the store header (460×215, wide), then the icon; lists and cards keep the 300×450 one
(they draw it smaller). Some games have no library cover at all (Assassin's Creed Liberation: both 404), so the page
shows the header at its own wide shape (`GameHeroCover`, natural ratio).

