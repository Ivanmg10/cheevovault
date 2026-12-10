# Activity section: best performance, most hours and the admin's PSN strip (#230)

The plan the design process asks for (`docs/design-process.md`), written 2026-11-29 for what was designed on 2026-11-28
(canvas in `docs/designs.md`: `ConceptA` the two lists, `BestPeriod`, `Aviso2` the floating strip). Built in
`feat/230-activity-best-period-hours`. The numbers' rules live in `docs/social.md`, the routes in `docs/architecture.md`.

## What is in

0. **The tab ignores the platform selector** (2026-12-10): every platform is shown and counted; only the plane of covers has
   a quiet switch of its own. Every bar, day and figure says more on hover or focus (habits: share, active days, the busiest
   hour or day; the month: both months on that day, both ranges and the change; a record bar: its period and points).
1. **Best performance in Vault Points, over the whole history.** Best day, week and month, all platforms added up, the rankings' own
   numbers (UTC days, Monday-UTC weeks), no longer the 60 days the browser held. A click on a period lists its achievements,
   always (RA from `raCache`, Steam and PSN from the database; Xbox is cut from its loaded year, and an older period is not a
   button). PSN not verified: the card asks to verify (`PsnUnverifiedLine`).
2. **The diary and Abandoned are gone**, with everything only they used (components, `useGamesInProgressPreview`,
   `GET /api/getGamesLastPlayed`, `activityJournal`, `getBestMonth`, five text keys in the nine languages).
3. **Two twin lists, "Most achievements" and "Most hours", both last 30 days**, all platforms (since 2026-12-10, one plane
   of covers with its own switch). Hours come from `playtime_days` (kept since 2026-11-21, so a short list says why); Xbox keeps none.
4. **A red strip for admins**, floating at the top of every page, when an account of the PSN pool is quarantined or its NPSSO
   expires within 7 days (production also lists pre's pool). Its link opens the admin panel on the PlayStation tab.

## What is reused

`score_periods`, `score_games`, `vaultGate`, `notHidden`; `raCache`, `steam_unlocks`, the PSN store; `playtime_days`,
`minutesInRange`; `useRetryingRead`, `useStorageValue`, `useWhenChanged`, `useConsoleVisibility`; `DayAchievementsModal`
(new `utc` prop) and `PeriodAchievementsModal`; `GameListRow`, `EmptyState`, `PsnUnverifiedLine`, `ErrorRetry`; the PSN pool's
`psnPoolStatus` and `daysUntil`. New in the library: `ui/AlertStrip` (specimen on `/design`, rule `alertStrip` in `uiGuard`).

## Decisions of 2026-11-28 and 29 (the owner)

Vault Points of all time; both panels 30 days; a click always lists; Xbox older than the loaded year not clickable; the banner
uses `requireAdminRole()` (not `requireAdmin`, no unlock needed), links to `/user?admin=psn`, shows on every page, and its texts
are in the nine languages.

## The visual redesign of 2026-12-10

From the canvas of 2026-12-10 (`docs/designs.md`: **B v3** with the scatter, proposal **2**), same sections, Gaming habits
untouched. The month is a pace line (this month added up day by day over the whole of last month, `ui/PaceChart`,
`utils/activityInsights.monthPace`) beside the three figures in display italic. Best performance is one line per record with its
recent periods drawn against it (`ui/RecordBars`, `recent` from the route) and one accent (the purple / yellow / red tones are
gone). Most achievements and Most hours are one card, a plane of covers (`ui/CoverScatter`, square-root scales, "pays off" and
"absorbs you" corners; a cover looked at grows, rings in the accent, draws its guides and says its numbers; a range bar under it zooms across, the plane refitted to the covers in the stretch, "see all"
beside the axis's name goes back); `MainPageTopHours`
is gone, its library matching is `hooks/useGameHours`. The rarest unlocks are a shelf of tiles (`main-page-rarest-tile`, eight).

## What is left

- Look at it on the preview: 390, 1280x800, 800x450, 760x360 and 2560 px, and in Firefox.
- The week and month dialogs group by the reader's local day; the period itself is UTC. A day at the edge of a week can read as
  the next week to someone far from UTC. The day dialog has `utc`; the other two could take it the same way.
- Another player's profile shows neither Best performance nor the hours plane (`/api/me/*` is the viewer's): if the owner wants
  them there, a route that takes the profile's player is needed.
- A PSN still syncing answers 202 on a period's list; the click's row stays busy while the hook retries.
