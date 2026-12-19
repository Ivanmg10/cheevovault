# Architecture

A map, not a spec. The rules each area must follow are in `CLAUDE.md` and the area docs it links; this
file says where things are and how they connect. Keep it current when you add
a folder, a data path or a cache.

## Request flow

```
page (src/app/(main)/…)            client component
  └─ hook (src/hooks/useXxx.ts)    owns the fetch and the state (useRetryingRead retries it)
       └─ context (src/context/)   shared library data, so pages do not refetch
            └─ fetch /api/…        src/app/api/**/route.ts
                 ├─ apiAuth        who is asking, whose data, whose key
                 ├─ cache          memory → Postgres (steam_cache table)
                 └─ client         raClient / steamClient / psnClient / igdbClient
                      └─ external API  (RA and Steam through fetchUpstream: deadline, retries)
```

- **Auth gate**: `src/proxy.ts` (Next 16's middleware) sends anyone without a
  session to `/authPage`, except the public paths listed in it and anything
  under `/compare/` and `/track/` (the public pages). API routes check for
  themselves. `/welcome` is signed-in only, like the rest.
- **Session**: NextAuth JWT, rebuilt from the `users` row on every read
  (`src/lib/authOptions.ts` + `src/lib/userRecord.ts`). Server code that needs
  the RA key uses `getServerSession(authOptions)`; the browser never sees it.
  Two providers: `credentials` (username + password) and `steam` (Steam OpenID via
  `src/lib/steamLogin.ts` and `api/auth/steam/*`: the callback leaves a signed ticket
  cookie, the provider and the Steam sign-up read it; `users.steam_login_id`).

## API routes (`src/app/api/`)

| Area | Routes | Notes |
|---|---|---|
| RetroAchievements | `get*` (gameData, recentAchievements, activityHeatmapYear…), `updateRaUser`, `unlinkRaUser` | Older flat names; keep them, the client calls them |
| Steam | `steam/*` (ownedGames, achievements, recentlyPlayed…, unlink) | Linked through Steam sign-in (`auth/steam?intent=link`); admins by name (`src/lib/steamAccount.ts`) |
| PlayStation | `psn/*` (link, `bootstrap`, `status`, `refresh`, `games`, `game/[npwr]`, titles, trophies, details, `verify`…) | **Pages read Postgres, never Sony (#179):** `psnSnapshot.ts` (the readers, 202 before the first sync), `psnStore.ts` (all SQL of the snapshot tables, `migrations/048`), `psnQueue.ts` (`psn_sync_jobs`) and `psnSync.ts` (the worker's phases, drained after PSN traffic and by `cron/psn-worker`); `psnRoutes.ts` the shared answers; `psnMetrics.ts` the numbers (#180: each Sony call and page read timed, `psn_timings`, `migrations/049`), `psnMode.ts` the bad-day switches, `utils/psnSyncStage.ts` / `psnSyncCopy.ts` where a sync stands in a person's words. Sony is reached by the worker, linking and verification only, through `src/lib/psnClient.ts` (the fetchers), the pool of service accounts (#178: `psnPool.ts` picks one per call, `psnAccounts.ts` its SQL and sealing, `psnTokens.ts` each sign-in, `psnAccountCheck.ts` the canary, `psnMaintenance.ts` / `psnAlerts.ts` / `telegram.ts` the upkeep and alerts), the budget per account `psnBudget.ts` and errors `psnErrors.ts`; `verify` proves the account is the user's (`src/lib/psnVerification.ts`, #176) and `src/lib/vaultGate.ts` lets only verified PSN count in Vault Points |
| Xbox | `xbox/{link,unlink,summary,titles,achievements,recentAchievements,details}` | OpenXBL via `src/lib/xboxClient.ts`; 1:1 with PSN but admin-only (`src/utils/xboxAccess.ts`); pages under `/xboxGame/[id]` |
| Library state | `pinnedGames`, `hiddenGames`, `favorites`, `perfectGamesOrder`, `groups` | Our own DB only |
| People | `users`, `users/search`, `public/user`, `follows/*` | Search reads our DB, never RA |
| Me (start-up) | `me/bootstrap`, `me/streak`, `follows/cards` | #101: the viewer's own; bootstrap reads only our DB, streak and cards reuse the platforms' loaders and routes |
| Me (Activity) | `me/best-periods`, `me/period-achievements`, `me/recent-hours` | #230: `requireSession()`, the viewer's own. `best-periods`: best day / week / month in Vault Points, all platforms added up, whole history, plus `recent` (the last 30 days, 16 weeks and 12 months) (`lib/bestPeriods.ts`, DB only). `period-achievements` (`?source=ra\|steam\|psn&kind=day\|week\|month&start=&lang=`): one period's unlocks (`lib/periodAchievements.ts`: RA through `raCache`, Steam and PSN from the DB); `400 unsupported` / `bad-period`, `502 upstream`, `503 unavailable`. `recent-hours`: the last 30 days of `playtime_days` per platform (`lib/recentHours.ts`, DB only). `getGamesLastPlayed` is gone (its only caller was the removed Abandoned card) |
| Collection | `collection/firsts` (GET) | The collection page's "first to last" (#171, `src/lib/collectionFirsts.ts`): `requireSession()`, database only, the session's own `score_games` rows with every achievement and not hidden (`notHidden('g')`; Xbox rows only for who `canUseXbox`); `{ firsts: { [gameKey]: 'YYYY-MM-DD' } }`, the first day being the smallest known (non-0) day of `score_games.unlocks` (migrations/040; the unix day, so a UTC day); `503 unavailable` (retryable). Private, never cached. Read by `useCollectionFirsts` |
| Collection | `collection/facts` (GET) | The collection page's charts 2 and 8 (#171, `src/lib/collectionFacts.ts`): `requireSession()`, database only; `{ hardest: { [gameKey]: { rarity, platinum, hardness } }, years: { [gameKey]: releaseYear } }` from `score_games.rarest` and `.hardness` of every platform (migrations/053 and 054; a game without `hardness > 0` is not ranked; a PSN game's platinum rarity from the stored trophy lists, migrations/048, is the share shown when it has one) and the release years: `game_release` (`src/lib/gameRelease.ts`, migrations/053), then `game_group_items.release_year` of the player's groups (migrations/023); `503 unavailable` (retryable). Private, never cached. Read by `useCollectionFacts` |
| Collection | `collection/hours` (GET) | The hours chart (#171, `src/lib/collectionHours.ts`): `requireSession()`, database only; `{ rows: { 'steam:620': [[day, minutes], ...] } }`, the player's `playtime_days` rows (migrations/050, 052) of finished, not hidden Steam and RA games and every PSN played title, so the page can say how many hours each game had when it got to 100 % (`hoursAtFinish`); `503 unavailable` (retryable). Private, never cached. Read by `useCollectionHours` |
| Wrap | `wrap/[year]/status` (GET) | The way in's light read (#172, slice 5): `requireSession()`, database only; `{ ready, seen, preview, figures? }` where `figures` is the banner's three counts and up to five covers, taken out of the snapshot's JSON in SQL (`readWrapStatus`); not ready is a 200 `{ ready: false }`; `400 invalid-year`. Private, never cached. Read by `useWrapStatus`, only inside 25 Dec to 6 Jan in the browser's zone (`utils/wrapEntry.ts`) or with `WRAP_PREVIEW`, through `context/WrapEntryContext.tsx` (in `MainProviders`, preview passed as a prop by the main layout); drawn by `components/wrap-entry/` (`wrap-seal` in the header, `wrap-entry-banner` on the home, `wrap-account-link` on the account page) |
| Wrap | `wrap/[year]/image` (GET) | The share image (#172, slice 4): `requireSession()`, the session's own snapshot, a 1080 x 1920 PNG drawn with `next/og` for `picks` (a closed list), `tz` (the browser's zone, for the days) and `lang`; `404 wrap-not-ready`, `400 invalid-year` / `invalid-tz`, `500 upstream` (retryable); `Cache-Control: private, max-age=300`. Read by `useWrapShare` (the dialog's preview, the download, the share sheet) |
| Wrap | `wrap/[year]/seen` (POST) | `requireSession()`; sets the session's own row's `story_seen_at` only while it is NULL (`markWrapStorySeen`, idempotent, never a name in the URL); `404 wrap-not-ready` (no row), `400 invalid-year`. Sent once by `useWrapSeen` when the story reaches its end or is skipped, never on a replay |
| Wrap | `wrap/[year]` (GET) | The annual wrap (#172): `requireSession()`, only the signed-in player's own `wrap_snapshots` row (`readWrapSnapshot`), `{ data, storySeenAt }`; `404 wrap-not-ready` (none yet, or an older `version`; with `preview: true` while `WRAP_PREVIEW` is on), `400 invalid-year` (no colour pair in `WRAP_YEARS`). Private, never cached. Read by `useWrap`; `wrap/[year]/build` (POST, only while `WRAP_PREVIEW=true`, `src/lib/wrapMode.ts`) builds the player's own preview (pass 0, cut at now, 3 an hour) through `useWrapBuild`; the page `/wrap/[year]` is `src/components/wrap-page/` |
| Rankings | `rankings` (public), `rankings/me`, `rankings/fill`, `admin/rankings` | Read stored scores; `fill` runs a pass. See Vault Points below |
| Account | `account`, `auth/*`, `changePassword`, `updateUserProfile`, `updateTheme`, `avatar` | `auth/ra/check`: an RA key checked before signing up with it (signed out, rate limited) |
| Admin | `admin/*` | Every one starts with `requireAdmin(req)`; `admin/wrap` (POST `{ userId }` or `{ all: true }`, optional `year`, `pass`) builds the annual wrap's snapshots now, answers counts only |
| Cron | `cron/sweepCache` (04:00), `cron/psn-worker` (04:30, the PSN sync queue: due syncs queued, sweeps, then drained 55 s; every minute on a Pro plan), `cron/scores` (05:00), `cron/psnToken` (09:00, mail when Telegram is not set), `cron/wrap` (24-25 December only, the annual wrap, #172: pass 1 from 24 Dec 10:00 UTC, pass 2 from 25 Dec 12:00 UTC, four runs each, does nothing outside its windows unless `?force=1`), `cron/psn-alerts` (09:15, PSN pool upkeep and Telegram; also run after PSN traffic every 15 min) | Scheduled in `vercel.json` (production only), need `CRON_SECRET` |
| Ops | `ops/psn/status` | The PSN pool's state for the owner's agent, `Bearer PSN_STATUS_TOKEN`, nothing secret |
| Admin PSN | `admin/psn/accounts` (+ `[id]`, `[id]/test`, `[id]/rotate`), `admin/psn/pool` | The PSN service accounts, `requireAdmin` + `logAdminAction` |
| Admin PSN (warning) | `admin/psn/alerts` (GET) | #230: **`requireAdminRole()`, not `requireAdmin(req)`** (the strip must show without the unlock). `{ problems: [{ env, label, kind: 'quarantined' \| 'npsso', daysLeft?, expiresAt? }] }` from `lib/psnAdminAlerts.ts`: this deployment's pool, and pre's too on production. Never a token, NPSSO, hint or online ID |

Routes answer structured errors with real status codes (400 bad input, 401/403
auth, 429 rate limited, 502/503 upstream).

## Whose data, whose key — `src/lib/apiAuth.ts`

- `requireSession` — a signed-in user, and the session's user (`auth.user.admin`, `.raid`…);
  every route that needs one starts with it (#119). `requireRaSession` / `requireSteamSession` /
  `requirePsnSession` / `requireXboxSession` — the same, with that platform linked.
- `requireViewerApiKey` — the viewer's own RA key; never a fallback.
- `dataOwner(req)` — on someone else's page, whose library is being read.

## Caches

| Layer | Where | Used for |
|---|---|---|
| Memory | `src/lib/raCache.ts` (`withCache`, LRU of 5000) | First level for RA, per instance |
| Postgres | `steam_cache` table, `src/lib/steamCache.ts` | Second level for RA (`ra:` keys), Steam, PSN, Xbox (`xbox:`) and IGDB; swept daily, with expired Xbox successes kept 30 days for explicit stale-if-error |
| Postgres | `steam_unlocks` table, `src/lib/steamUnlocks.ts` | Every Steam unlock read, dated, per user and Steam account: the streak and activity use it past the games read live. Not a cache: kept until Steam is unlinked |
| Postgres | `game_release` table (`migrations/053`), `src/lib/gameRelease.ts` | One row per game (source, game id, year or NULL = checked and unknown), the same for everyone; filled by the RA score read, the PSN enrichment's IGDB art (PS3/Vita), the Xbox details route and, bounded to 10 games a pass, Steam's store in the score pass; read by `collectionFacts.ts`. `score_games.rarest` (same migration) is the lowest rarity among a game's earned achievements, written by the score refresh; a NULL one is read once more (`rarityPending`), -1 = no rarity known. `score_games.hardness` (`migrations/054`) is the same game's difficulty on the Vault Points' scale (`log10(1 / relative rarity)` of that achievement), NULL/-1 as `rarest` |
| Postgres | `playtime_days` table (`migrations/050`), `src/lib/playtimeDays.ts` (writes, called from Steam's `withLastPlayed` and the PSN `enrich` phase), `src/utils/playtime.ts` (`minutesInRange`, the reader) | Hours played per game and day for Steam, PlayStation and, since #227 (`migrations/052`), RetroAchievements (recorded by the score refresh's `raPlan` and `/api/getGameProgression`; `loadKnownPlaytime` feeds `GET /api/ra/playtime`, read once by `context/RaPlaytimeContext.tsx` and used through `hooks/useRaPlaytime.ts` (`useRaPlaytime`, `useRaGameMinutes`), database only): a row each day a game's total rose, so the wrap and the trajectory can ask for minutes in a period. Capped per person, gone with the user or the unlink; without the table it only logs |
| Postgres | `wrap_snapshots` table (`migrations/051`), `src/lib/wrapStore.ts` | The annual wrap (#172, `docs/wrap-plan.md`): one snapshot per player and year (`WrapSnapshot`, `src/types/wrap.ts`, versioned), built ahead, never on a read; `story_seen_at` locks a snapshot the player has seen (never a pass-0 preview, which the real passes always rebuild). Version 2 (`named` first/last achievements, RA's RetroRatio, Steam's average rarity and perfect count). Built by `wrapBuild.ts` (reads: `wrapRa.ts` the player's own RA key, `wrapSteam.ts` over `steam_unlocks`, `wrapPsn.ts` over the PSN store only, `wrapXbox.ts` admins only, `wrapInputs.ts` the score, hours and points) through the pure `utils/wrap*.ts` (`wrapAssemble.ts` joins them), run by `wrapJob.ts` (resumable, two passes, then `compareAll` in UTC) from `cron/wrap` and `admin/wrap` |
| Postgres | `steam_playtime` table (`migrations/045`), `src/lib/steamUnlocks.ts` | Each Steam game's minutes when the owned list was last read, and when they last rose: dates games Steam leaves undated (#113, `docs/platforms/steam.md`). Not a cache: kept until Steam is unlinked; without the table it only logs |
| Postgres | `psn_players`, `psn_player_games`, `psn_player_trophies`, `psn_games`, `psn_trophies` (`migrations/048`), `src/lib/psnStore.ts` | PSN snapshots (#179): what Sony said about each linked account, written by the sync worker, read by every PSN page and the PSN score. Not a cache with a TTL: a sync replaces it (the delta: games whose last trophy moved), and an account nobody links any more is swept daily. Definitions and rarity are per game, shared by every player; texts per language |
| HTTP | `src/lib/httpCache.ts` (`cachedJson`) | `Cache-Control` on the response |

Change the shape of a cached value → bump its key's version (`gameData_v2:` →
`_v3`) in the same change.

Hidden-game visibility is a projection, not a canonical-cache key. Listing routes apply
`src/lib/gameVisibility.ts` after the cached read and disable browser reuse; shared client providers
apply the same `source:id` rule for immediate hide/show. Raw `fullLibrary` remains available to direct
game pages. Stored score periods are rebuilt and a shared Postgres revision changes the five-minute
ranking-cache key in every instance on visibility changes.

Xbox server loaders share one OpenXBL guard: a 5 s timeout, a PostgreSQL-backed
150-call hourly budget, and per-instance 429 cooldown. `xboxTelemetry.ts` uses
`AsyncLocalStorage` to attach sanitized operation logs and request-scoped counts
without XUIDs or gamertags. Xbox responses carry `X-Request-Id`,
`X-Xbox-Upstream-Calls`, cache outcomes, observed rate limits, and explicit
`X-Xbox-Stale` / `X-Xbox-Partial` markers. Library entries use `xbox:titles:v7:`;
assembled feeds use `xbox:feed:v2:` and include the latest-played fingerprint.

## Vault Points (rankings)

Scores are worked out ahead of time, not when a page asks (plan and formula:
`docs/rankings-plan.md`):

1. **Refresh** — `src/lib/scoreRefresh.ts`. Lists each linked platform's library
   once (RA `GetUserCompletionProgress`, Steam owned games, the PSN snapshot,
   `xboxLibrary`), and reads again only games whose last unlock moved
   (`change_key`), a few per run per platform (`READS`); the rest score
   provisionally from the list (a game with no `rarest` yet is read once more too, #171; the Steam pass also asks the store for up to 10 release years). Each platform at its measured pace (`PACE`; PSN
   from its stored trophies since #179, no Sony call; the sync's `score` phase runs a pass after new trophies). Triggered when a platform is
   linked (`onPlatformLinked`), by the client while the fill is unfinished
   (`useVaultFill` in `VaultFillProvider` → `POST /api/rankings/fill`), after the
   presence heartbeat when a score is 6 h old, and by `/api/cron/scores`. Progress
   is kept in `steam_cache` (`score:fill:<user>`) for the screens.
2. **Formula** — `src/utils/vaultScore.ts` (pure), fed by the per-platform
   mappers in `src/utils/vaultScoreInputs.ts`; levels in `src/utils/vaultLevel.ts`.
   `src/utils/completionDates.ts` supplies the separate nullable base-completion date used by the
   completion bonus. PSN/Xbox library responses are enriched through existing achievement caches;
   Steam uses `lastUnlock` and Xbox `unlockedAt` when the current set is complete.
3. **Storage** — `score_games` (one row per game, its points and
   unlocks by day), `score_periods` (weeks and months, rebuilt per user),
   `score_snapshots` (Monday ranks, for the arrows). `migrations/040`.
4. **Reading** — `src/lib/rankings.ts`: `loadRanking` (global lists cached 5 min
   per instance), `weeklyTrend` (each row's last 8 weeks, from `score_periods`), `vaultTotals`
   for badges on cards and profiles, `presenceOf`, and `profileTeaser` (a listed user's public card
   at `/user/<name>` signed out, and its link preview). `GET /api/rankings` pages the list 20 at a
   time (`offset`), lists the five most active this week (`hot`) and returns the viewer's zone (`above`/`below`, 2 each by default, up to 50).
   Every request still ranks everyone in memory: fine for thousands of users; for far more, a
   table of totals per user indexed by points (one migration) would let a page and a rank be
   read straight from the database.

## Database

- Pool: `src/lib/db.js` (`pg`, max 5 connections; Neon in production).
- Schema: the numbered files in `migrations/`, run in order. A migration ships
  in the same commit as the code that needs it, and gets a mention in the PR's
  Notes.
- `develop` and production share the database.

## Client side

- **Contexts** (`src/context/`): library data per platform (`GamesDataContext`,
  `SteamGamesDataContext`, `PsnGamesDataContext`, `XboxGamesDataContext`), recent achievements,
  pinned/hidden games, theme, language, which platform is shown, and
  `SubjectContext` (whose profile is being looked at).
- **What a page asks for** (#101): each data context loads on its first reader (`request()`;
  `{ passive: true }` reads `isLinked` without loading), so a route pays only for what it shows. At
  start-up a signed-in page asks `me/bootstrap` (preferences, hidden games, Vault Points, one DB
  read; `bootstrapPart` hands each reader its part once) and the header `me/streak` (a few bytes,
  counted on the server). The home mounts its self-loading sections when idle (`useWhenIdle`);
  Following reads `follows/cards`, which calls the profile routes' handlers in-process.
  `scripts/measure-api-calls.js` counts a route's `/api` calls. Coming back to a page paints its
  last answers (`lastAnswers`) and reads again; RA pictures are kept in localStorage (`raArtStore`);
  on-every-load work is limited per tab (`dueInThisTab`).
- **Hooks** (`src/hooks/`): one per concern; fetches live here, not in
  components. `useWhenChanged`, `useStorageValue`, `useIsClient` are the
  building blocks the lint rule pushes towards (see `CLAUDE.md` → State and effects).
  `useRetryingRead` is the GET that retries in the background (`scheduleRetry`) and paints the
  last answer (`lastAnswers`); the RA providers and hooks, pins and the showcase read through it.
- **The collection page** (`/coleccion`, #171, `docs/collection-plan.md` slice 1): `src/app/(main)/coleccion/page.tsx` (private, `noindex`, its title in the reader's language through `generateMetadata`) and its `loading.tsx`; `components/collection-page/CollectionPage.tsx` reads through `hooks/useCollectionData.ts` (the libraries the home shares and `perfectGames.ts`' rule for what is finished: games, the player's order, dates, the latest; `isLoading` covers every linked platform, so the page lands whole) and `hooks/useCollectionFirsts.ts`, and draws `collection-hero` (the latest game's cover at its own ratio, fading into the text through a mask), the home's `CollectionNumbers`, `collection-calendar` (a real table: year by month, a year opens its games), `collection-pace` ("this year" and the little bars of `collection-bars`), `collection-growth` (the home's lazy `AchievementsLinePlot` with `ticks`, `dotWhen` and `marks`, and `collection-growth-tooltip`), `collection-weekday`, `collection-gaps`, `collection-span` (its own skeleton and retry) `collection-charts` (the seven charts under "More about your collection": hours, hardest, time of day, console, platform per year, months, age; each its own folder over `collection-chart`'s card, `collection-rows` and `collection-bars`; data from `hooks/useCollectionCharts.ts` and `utils/collectionCharts.ts`) and `collection-all-games` (my order / by year / by month, `useCollectionView`, synced key `collection-view`, over the home's `CollectionTile`). What they show is worked out by `utils/collectionStats.ts` (pure: dated games, calendar, pace, growth by month, milestones, weekday, gap, month run, spans); `collection-page-skeleton` is the page's skeleton. The home's Collection shelf links here ("See all"), only on the player's own page.
- **The wrap page** (`/wrap/[year]`, #172, `docs/wrap-plan.md` slice 2): `src/app/(main)/wrap/[year]/page.tsx` (a year with no pair is a 404, `noindex`) and its `loading.tsx`; `components/wrap-page/WrapPage.tsx` reads through `useWrap` (the states: skeleton, not ready, retry) and draws `wrap-page-body/WrapPageBody.tsx`: the hero, five acts (`wrap-page-act`, each entering as it is scrolled to) and the end, each block its own folder (`wrap-year-total`, `wrap-game-of-year`, `wrap-finished`, `wrap-months`, `wrap-streak`, `wrap-hours`, `wrap-heat`, `wrap-ends`, `wrap-rarest`, `wrap-platform` with `wrap-chapter`, `wrap-top-games`, `wrap-ra-*` (with `wrap-ra-ratio`), `wrap-psn-*`, `wrap-steam-figures`, `wrap-rare-list`, `wrap-xbox`, then `wrap-place`, `wrap-points`, `wrap-archetype`, `wrap-end`; `wrap-not-ready` and `wrap-preview-notice` for the preview) over the shared `wrap-block` card, `wrap-cover` (natural ratio) and `wrap-badge`. What the blocks draw comes from `utils/wrapView.ts` (`buildWrapView`: everything worked out once, a block with no data is `null` and left out), built from `utils/wrapYear.ts` (the unlocks cut to the player's year and counted in the browser's zone: months, best day and week, streak, hours, first and last, the calendar; the games' lists), `utils/wrapArchetype.ts` (the first rule that holds), `utils/wrapText.ts` (`fill`, `fillNodes`, `spanText`) and `utils/wrap.ts` (`WRAP_YEARS`, the year's colours as custom properties). The page's type sizes are `components/wrap-page/wrapStyles.ts`. **The story** (slice 3, `src/components/wrap-story/`): `WrapStory` (lazy from `WrapPage`) shows the page's own blocks one at a time, full screen, on the first visit and on a replay: `utils/wrapStory.ts` (`storyScreens`, `storyActs`, `crossesCurtain`: which screens exist, from `buildWrapView`), `hooks/useWrapStory.ts` (position and the curtain's timing, the welcome's `CURTAIN_MS`), `hooks/useStoryInput.ts` (keys, swipe), `hooks/useStoryFit.ts` + `utils/wrapFit.ts` (the type steps down in rem), `hooks/useWrapSeen.ts`; its parts are `wrap-story-screen` (the switch to the blocks, drawn inside `wrap-page/wrap-block/WrapStoryContext`), `wrap-story-header`, `wrap-story-bar`, `wrap-story-curtain` (the welcome's `WelcomeCurtain` dressed in the year), `wrapStoryStage.ts` (the tint) and `wrapStoryLabels.ts` (what a screen reader hears). **The share image** (slice 4, `src/components/wrap-share/`): `WrapShareButton` (the primary "Share your year" in the end of the story and of the page; it lazy-loads `WrapShareDialog`, a `Modal` `md` with `WrapSharePicks` and `WrapSharePreview`) over `hooks/useWrapShare.ts` (the picks, the debounced preview URL, the download and the Web Share API). The picks and the image's address are `utils/wrapShare.ts`, what the image says is `utils/wrapShareContent.ts`, how it is drawn `lib/wrapShareImage.tsx` (`next/og`) and what it loads `lib/wrapShareAssets.ts` (Barlow from Google Fonts, covers as data URIs; either may fail without failing the image); the route is `api/wrap/[year]/image`.
- **Components** (`src/components/`): one folder each, sub-components in
  `parent-sub/ParentSub.tsx`. Shared UI primitives in `components/ui/`.
  A family of per-platform components is one shell plus an adapter per platform
  (`docs/platform-shells.md`, #125): the game page table and mosaic share `achievement-table/` (with
  `hooks/useAchievementTable`, `utils/achievementTable`, `types/achievementTable`), and RA's,
  Steam's, PSN's and Xbox's `*GameInfoTable` are its adapters at their old paths.
  `achievement-view-toggle/` switches between rows and `achievement-table/achievement-table-mosaic/`. A game card in a
  group is `groups/group-game-card/GroupGameCard` (adapters `SortableItem`, `Steam-`, `Psn-`,
  `XboxSortableItem`), and a game on a category page is `status-game-card/StatusGameCard` (adapters
  `StatusGameItem`, `Steam-`, `Psn-`, `XboxStatusGameItem`); the two share their pieces in
  `game-card-*/` (cover, title, mark, progress, line, dates, playtime, platform tag, expand button)
  and `types/gameCard.ts`. The grid of an achievement's badges is `badge-grid/BadgeGrid` (adapters
  `AchievementGrid`, `Steam-`, `Psn-`, `XboxAchievementGrid`; `useBadgeTooltip`, `types/badgeGrid`), a
  game in the recent feed is `feed-game-card/FeedGameCard` (adapters `RaGameItem`, `Steam-`, `Psn-`,
  `XboxGameItem`, `PsnCollectionItem`), a platform's category section is
  `platform-category-section/PlatformCategorySection`, and an opened game is
  `game-expanded-layout/GameExpandedLayout` with `badge-grid/lazy-badge-grid/LazyBadgeGrid` for the
  grid's loading, failure and empty states. A platform on the account page is
  `user-page/user-platform-card/UserPlatformCard` (identity as data, the small ringed disconnect beside "Connected" with its `platform-unlink-dialog/PlatformUnlinkDialog` confirmation, and its toasts;
  adapters `UserRaCard`, `UserSteamCard`, `UserPsnCard`, `UserXboxCard`, also on `ConnectAccounts`), with
  `user-platform-link-form/` for PSN and Xbox; the admin panel's per-platform rows come from
  `utils/adminPlatforms.ts` (`ADMIN_PLATFORMS`). The link and unlink SQL of the user and admin routes is
  `lib/platformLinks.ts` (each route keeps its own auth, checks, answers, mails and logs).
  The library's pages are one component, `library-page/LibraryPage` (`category`: `playing`, `completed`,
  `wantToPlay`, or `all` for `/allGames`, #129): the `[category]` route and `/allGames` only pass it their
  status. Its one row of controls is `library-toolbar/LibraryToolbar`; which page takes which game is
  `utils/libraryCategory.ts` (`inCategory`, and `detailCategory`: on "all" a game opens as its own status).
- **Utils** (`src/utils/`): pure functions — mappers per platform
  (`steamMappers`, `psnMappers`), library entries and insights, `aiExport`. The shared helpers
  (#119): `dates.ts` (the platforms' UTC dates, day keys (yours on your calendar, the rankings' in UTC), dates in the reader's language),
  `raAssets.ts` (RA's picture URLs, as `lib/steamAssets.ts` is Steam's), `gameRef.ts`
  (`GAME_SOURCES`, `PLATFORM_NAME`, `raGameId`, game keys and pages), `gameAchievements.ts`
  (one game's achievements on any platform, through the routes its page uses), `artWall.ts` (the art wall's
  covers, which the sign-in's wall, the landing's backdrop and its closing band deal from). The types
  every platform shares are in `src/types/game.ts`.
- **Server helpers** (`src/lib/`, #119): `secrets.ts` (the app secret, HMAC, constant-time
  compares, the cookie reader, the cron check; each caller's key derivation is pinned by its
  test), `upstreamFetch.ts` (RA's and Steam's deadline and retries), `notHidden()` in
  `gameVisibility.ts` (the SQL that leaves hidden games out).
- **i18n**: `useLanguage()` gives `T`; strings in `src/translations/<lang>.ts`.
  The public comparison/how-to pages keep their prose apart, in
  `src/translations/seoPages.ts` (English and Spanish, others fall back to
  English), so every other page does not download it.
- **Public pages** (`/compare/[slug]`, `/track/[slug]`): one entry each in
  `SEO_PAGES`; the routes, the sitemap and the footer links all read that list.
  Rendered by `SeoPage`, with the FAQ as `FAQPage` JSON-LD from `SeoPageRoute`.
- **Showcase**: `ShowcaseProvider` (in `MainProviders`) holds the user's own
  achievement showcase (`useShowcase` → `/api/showcase`, table
  `showcase_achievements`); a public profile reads someone's with `useShowcase`
  under `SubjectContext`. Pinned achievements (`/api/favorites`) are own-only.
- **Presence**: `PresenceHeartbeat` (mounted in `MainProviders`) runs
  `usePresenceHeartbeat`: `POST /api/presence` on arrival, every 2 min and on
  coming back to the tab, only while it is visible. The route writes
  `users.last_seen_at` at most once a minute. `presenceColumns()`
  (`src/lib/presence.ts`) turns it into `online` / `lastSeenAt` for whoever shares
  it (`show_presence`), in every query that shows other users; `PresenceDot` and
  `PresenceLabel` draw it.
- **Themes**: `THEMES` in `src/types/types.ts`, CSS variables in
  `src/app/globals.css`, applied before paint by the script `themeScript()` builds
  (`src/utils/themeIcon.ts`) for `src/app/layout.tsx`. It also sets the favicon, the logo
  in the theme's accent as a data URL on the layout's `<link id="theme-icon">`;
  `public/icon.svg` is that logo in the default theme, for no JavaScript and the manifest.
  The picker (`ThemeModal`, the welcome's style step) offers them as a base and an option under it
  (`src/utils/themePicker.ts`), each option a `ui/ThemeScreen`.
- **Language**: `LanguageContext` shows the saved choice (`app-language`, in storage and in a
  cookie of the same name), else the first of `navigator.languages` the app has (`pickLanguage`,
  `src/utils/languages.ts`), else English; the detected one is never saved. `(main)/layout.tsx`
  renders in the request's language from the server (`serverLanguage`: the cookie, else
  `Accept-Language`) through a `LanguageProvider initial`; static pages render English until
  they hydrate.
- **Welcome** (`/welcome`, `src/app/welcome/`, outside `(main)` so it has no app
  header): `WelcomePage` and its steps in `src/components/welcome-page/`, the step
  state in `useWelcomeSteps` (this tab's sessionStorage, `welcome-progress`, so Steam's
  sign-in round trip lands back on its step). Linking reuses `useRaLink`, `useSteamLink`
  (`next=/welcome` is an allowed return) and `usePsnLink`; the profile, style and privacy steps
  reuse the account page's fields, and style shows the Layout modal's sample. The curtain is `welcome-curtain/WelcomeCurtain` (shared with
  the sign-up forms, which start it: `useWelcomeEntry`). The rest of its motion is a CSS module (`WelcomePage.module.css`)
  and its titles use the `font-display` face (Barlow Condensed, `display` in
  `src/lib/fonts.ts`), loaded only there. Sign-up (`RegisterUserForm`, a new Steam
  account in `useSteamSignup`) signs in and goes there.

## Design system (see `design-system.md`)

- `src/app/globals.css`: the themes' colours and the design's tokens (shapes, sizes, motion); the round design is `:root[data-shape="round"]`.
- `src/components/game-picker/GamePicker.tsx` (+ `-footer`, `-id-row`, `-tile`, `-chip`, `hooks/useGamePicker`): the one "pick games from your library" dialog behind pin game, add game to a group and favourite game; `utils/raGameId.ts` reads a pasted RA id or link (the search uses it too). `country-list/CountryList` is the one country list (the location dialog and the admin's editor). `achievement-window/AchievementWindow` is the shell of RA's and the other platforms' achievement windows (`docs/platform-shells.md`). `period-achievements-modal/` is the dialog of a week, a month or any stretch (the week's days come from `utcWeekDays`; `week-achievements-modal/` is gone): two panes of `period-achievements-days/` (the days) and `period-achievements-day/` (a day by game, `-game-group/` each game), which `day-achievements-modal/` (the heatmap's day, with `day-achievements-awards/`) reuses; the day → game grouping is `utils/periodDays.ts`.
- `src/components/ui/`: the library; `ui/shape.ts` (`SLANT_PLATE`, `MARK`) is how a big piece leans on the one angle and how the mark is drawn (#127).
- `src/components/shape-sync/ShapeSync.tsx` (mounted in `app/providers.tsx`) puts `shape-style` on `<html>`; `app/layout.tsx` has the script that applies it before paint.
- `src/app/(main)/design/page.tsx` + `src/components/design-catalog/`: the catalogue, admins only.
- `src/utils/streakTier.ts`: the streak's tiers and their hues.

## Tooling

- [Local development](local-dev.md) starts in `scripts/local/local.mjs`. It checks the listener,
  this worktree's Next lock and HTTP health. `helpers.js` decides whether to start, reuse or
  restart each detached server. `next.config.ts` reads `NEXT_DIST_DIR` so the app (`.next`)
  and mock (`.next-mock`) have separate locks and build output.
- `scripts/mock/start.mjs` seeds in-memory PGlite and starts Next with a server fetch preload.
  `network.js` and `playwright-art.mjs` share the image lookup in `art.js`.
- The root layout mounts `src/components/mock-pill/MockPillSlot.tsx` next to the toaster.
  Only `NEXT_PUBLIC_MOCK=1` loads the pill in the browser. `src/hooks/useMockPersona.ts`
  reconciles the stored choice with NextAuth on the client. The mock supplies five accounts
  through `NEXT_PUBLIC_MOCK_PERSONAS`. Missing or invalid data leaves only Signed out.

- `.githooks/pre-commit` bumps the patch in `src/lib/version.ts` and syncs
  `package.json`; `.githooks/commit-msg` enforces Conventional Commits.
- `.github/workflows/pr-description.yml` fails a PR whose description leaves a
  section of the template blank; `pr-issue.yml` (`linked-issue`) fails one that
  resolves no open issue (GitHub closes it when the PR is merged). Issue forms:
  `.github/ISSUE_TEMPLATE/`.
- Tests sit next to the file they cover (`*.test.ts(x)`); fixtures in
  `src/test-utils/`.
- `graphify-out/` is a generated knowledge graph of the code (the `/graphify`
  skill); regenerate it rather than editing it.
