# RetroAchievements (RA)

Moved out of `CLAUDE.md` on 2026-11-07 (#124). Sign-up with an RA key: `../accounts.md`. How RA fails:
`README.md` here.


- **The cache already lives in Postgres.** `withCache` (`src/lib/raCache.ts`)
  keeps memory as a first level and `steam_cache` as the second, under `ra:`
  keys, so a cold start or another instance does not ask RA again. Skipped in
  development, where memory is cleared on purpose. Bump a key's `_vN` when the
  shape of what it returns changes.
- **A 429 waits.** `fetchRA` honours `Retry-After` up to `MAX_RETRY_AFTER`
  (5 s) and retries; a longer ask is thrown. Other 4xx are never retried.
- **Keys are sealed at rest** (`src/lib/raKey.ts`, `migrations/043_ra_key_sealed.sql`, applied to pre
  2026-10-31; any other database needs it first, or linking answers 500; reads still work). `users.raid` is read through `readRaKey`, never directly: a key from
  before sealing reads as it is, until it is linked again. `raid_hash` keeps one key to one account.
  Changing `NEXTAUTH_SECRET` makes every key unreadable and everyone links RA again.
- **Whose key.** Never a shared app key (see "What RA said" below). On the user's own
  page the call uses their `raid`; `requireViewerApiKey` never falls back to
  another key. On someone else's page `dataOwner` (`src/lib/apiAuth.ts`) signs
  with the **viewer's** key when they have one, and otherwise with the **page
  owner's**, so a viewer with no RA account still sees it. That last case
  spends one user's key on other people's visits; it is an open question for RA,
  not something settled. `raid` stays server-only either way.
- The user search (`/api/users/search`) only reads our database; it never calls RA.
- **What RA said, and what is open** (from the roadmap): wait for the API v2 with OAuth before changing
  how accounts are linked ([RAWeb releases](https://github.com/RetroAchievements/RAWeb/releases)).
  **RA's answer was clear: each user with their own key.** No shared app key and no looking names up
  with one — `requireViewerApiKey` never falls back to one, and its test says so. The RA modal explains
  why the key is asked for. **Open:** a viewer with no RA account is served with the page owner's key
  (above); ask RA whether that counts, and if not, ask the viewer to link their own. Revisit when OAuth lands.
- **RA game pictures are kept in the browser** and **RA unlocks are sent slim**: see `../performance.md`.

## Release year and rarest achievement (#171, `migrations/053`)

- **`Released` comes with the same per-game answer** as the hours (`API_GetGameInfoAndUserProgress`): a date text
  ("1998-03-05", "March 1998"). The score refresh's `raPlan.read()` records its year in `game_release`
  (`recordReleases('ra', …)`, `src/lib/gameRelease.ts`, parsed by `parseReleaseYear`; a missing date is a NULL year,
  "checked, unknown"). It is the same for everyone, so one row per game serves every player. No new call: games that
  were scored before 053 are read once more by the rarity backfill (below), which records their year on the way.
- **The rarest earned achievement** (`score_games.rarest`) is the lowest `NumAwarded / NumDistinctPlayers` among the
  achievements the player earned (the raw share, not the few-players softened one that scores the game). Written by the
  same read. A game scored before 053 has it NULL and is read once more; -1 means read and no rarity known (details in
  `docs/collection-plan.md`).

## Play time (#227, `migrations/052`)

- **RA does give play time**, one game per call: `UserTotalPlaytime` in `API_GetGameInfoAndUserProgress`
  (`getGameInfoAndUserProgress`), and nowhere else. **The unit is seconds**, checked on the owner's real answers on
  2026-11-22 (Pokémon FireRed, mastered: 59,616 = 16.6 h, which the owner confirmed). `raPlaytimeMinutes`
  (`src/utils/raPlaytime.ts`) is the one place that knows it and turns it into the minutes the app keeps (null when
  the value is missing, not a number or negative; 0 stays 0). `docs/archive/steam-integration-v2-plan.md` still says
  "RA has no playtime": that no longer holds (the archive is not edited).
- **Where it is shown:** the game page's header (a tile, `T.steam.playtime`, same formatter as the other platforms;
  nothing for 0 or missing), the RA library detail (a fact), the collection's "Total play time" and the RA stats card
  (the known hours, `GET /api/ra/playtime`, database only), and the wrap's "Most played" of the RA chapter. Wherever
  Steam, PSN and Xbox show a game's hours (2026-11-22): the home's recent feed row (`RaGameItem`, a clock fact before the
  date), the category cards' points line (`StatusGameItemLines`), a group card's points line (`SortableItem`) and the
  "playing now" card (`MainPageProfileRaGame`, after the console). A row never asks: it reads
  `useRaGameMinutes(gameId)`, which draws on the **one** read held by `RaPlaytimeProvider` (`context/RaPlaytimeContext.tsx`,
  in `MainProviders`, loaded on its first reader, `/api/ra/playtime` once per page). It is the viewer's own: on
  someone else's profile (`useSubject()`) every reader gets nothing, whatever the provider above holds. Not shown
  where the others do not: the pinned rows' line, the expanded panels (Steam's replaces points with hours; RA's
  stats keep the points) and the library list rows. A new place that shows an RA game's hours uses the hook, never
  its own fetch. The collection's "hours until the 100 %" chart does not use the hook (the lifetime total): it reads the day rows
  (`GET /api/collection/hours`) and shows a game only when a row exists on or before its completion day.
- **Where it is recorded** (`recordPlaytime(userId, 'ra', …)`, the table of `docs/platforms/steam.md` → Hours per
  day, `playtime_days.source = 'ra'`): the score refresh's per-game read (`raPlan` in `src/lib/scoreRefresh.ts`) and
  `/api/getGameProgression` (after the answer, the session user's own progress only). Never in `src/lib/wrapRa.ts`:
  its cache is per game and shared between users. A game's first row is its baseline, so hours before the tracking
  began are never put on a day: the wrap counts RA hours from the day each game was first read.
- **Backfill for accounts that already existed, with no new call.** The score refresh reads a game only when its
  `change_key` (last unlock) moved. For RA only, a game with **no `playtime_days` row** is also treated as pending
  (`Candidate.needsRead`; the set of games with hours is one query per RA pass), so each RA game is read once more,
  at the existing `PACE` (one at a time, 300 ms apart) and per-pass limits; the baseline row it writes (even with 0
  minutes) makes it done again. A new account needs nothing special: its first pass reads every game anyway. If that
  query fails (migration 052 not applied) it is logged and nothing is re-read. **Not covered:** games with no
  unlock at all (the score never reads them), so the totals are close to complete, not exact. A fill's progress
  shows "reading" again for existing accounts while the backfill runs.
- Unlinking RA deletes its rows (`unlinkPlatform` → `forgetPlaytime(userId, 'ra')`); `T.privacy` says so.
