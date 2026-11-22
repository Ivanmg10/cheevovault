# The annual wrap — build plan (#172)

Status (2026-11-22): **slices 1, 2, 2b, 3 and 5 built** (slice 5: the way in, below; slice 1: snapshot, job, comparisons, admin build, `migrations/051` applied to pre and production on 2026-11-21; slice 2: the page `/wrap/[year]` and `GET /api/wrap/[year]`; 2b: preview mode and snapshot version 2; slice 3: the story and `POST /api/wrap/[year]/seen`; the page and the story are to be checked on screen); slice 4 (the share image) is built on its own branch. Design approved: v5.1 on the
[wrap canvas](https://claude.ai/artifact/P4EH6b81mF7NUKNytkUc4o#page-v5) (boards `V5`, `V5-pagina`, `V5-movil`,
`V5-pagina-movil`, `V5-imagen`; every round in `docs/designs.md`). The owner's answers and decisions are on #172.
Wanted live on **25 December 2026**. Built in slices by agents, reviewed between slices.

## What it is

One CheevoVault wrap of the player's year, **1 January to 24 December**, never one per platform.

- **The first visit is a story** (one screen at a time, tap, swipe or arrow keys; the welcome's curtain between acts).
  Whether it was seen is kept **with the account** (across devices). Every later visit opens **the page**: the whole
  year top to bottom.
- **It lives** at `/wrap/2026`. From 25 December to 6 January (**in the browser's zone**) the home shows a banner and
  the **top bar** shows the wrap's entry with a frame in **the year's colour**, a new colour each year. After 6 January
  it stays reachable from the profile; the banner and the top bar entry go.
- **Private by default.** Only the player sees their wrap. The share image carries only what the player picks.
- **No Xbox** for anyone but admins (counted for an admin's own wrap only, never in comparisons).

### The screens (from the v5.1 board, in story order)

| Act | Screens |
|---|---|
| Intro | "Tu año en CheevoVault" (or "Tu primer resumen" for a player who joined this year) |
| Tu año | achievements this year (the big count), then after a rule and "Tus juegos": games played and games new this year |
| Tus juegos | game of the year **by hours** (from `playtime_days`), game of the year by achievements, "Terminados del todo" (every 100 % of the year: masteries, completions, platinums, perfect Steam games; top to bottom in a box that scrolls with a fade) |
| Tu ritmo | the months (bars), your best day, the longest streak (in its tier colour), when you play (by hour), the first and the last achievement of the year, the rarest of the year (badge) |
| Cada plataforma | a chapter per linked platform in its colour (the curtain between them). RA: "Con más logros", hardcore or softcore, the most valuable achievement, your consoles. Steam: "Más jugados" by hours, rarity. PSN: "Más jugados" by hours, by grade, PS4 or PS5 |
| Tu sitio | comparisons with CheevoVault ("más que el N % de los jugadores"), Vault Points of the year, **the archetype** |
| End | "Compartir tu año" and "Ver tu año entero"; "Hasta 2027" |

The page stacks the same blocks. Art: a badge for an achievement subject, a cover for a game subject, covers at their
natural ratio (`GameHeroCover` rules). A player with little data gets a short wrap, never an empty one: a screen whose
data is missing is skipped, never drawn empty (the canvas's `nuevo` and `tranquilo` states show which).

## Data: a snapshot built ahead, never on a read

**The page reads only the snapshot.** It is built by a job, per player, from what the server already keeps or can read
with the player's own credentials:

| Source | What | Where |
|---|---|---|
| RA | the year's unlocks, raw | `src/lib/raYear.ts` (the player's own key through `readRaKey`; cached, 3 calls at once) |
| Steam | the year's unlocks | `steam_unlocks` (kept by the score refresh, which reads every played game) |
| PSN | the year's trophies | `psn_player_trophies` + `psn_trophies` (grade, rarity), store only, **no Sony call** |
| Hours | minutes per game in the year | `playtime_days` + `minutesInRange` (#208: **only from 21-22 November 2026**, see Watch out; RetroAchievements' too since #227, from `UserTotalPlaytime`, so its chapter has "Most played" by hours, only for games with an unlock in the year) |
| 100 % of the year | completion dates | `src/utils/completionDates.ts` (the one rule per platform), never `lastPlayed` |
| Vault Points of the year | the year's months | `score_periods` (`kind = 'm'`), through `vaultGate` (only verified PSN) |
| Names, art | games and achievements | what each platform's store or cache already holds; RA through `raAssets` |

Hidden games and hidden consoles never count (`notHidden`, the console visibility preference read on the server).

### Days in the player's zone, comparisons in UTC

The server keeps no time zone. So the snapshot keeps **the year's unlocks themselves**, compact (time, platform, game
key, achievement key: about 2,000 rows for a heavy player, a few tens of KB of JSON), plus everything that does not
depend on the day (games, hours, 100 %, rarest, points, comparisons). **The page derives day-based figures** (best day,
streak, months, by hour, first and last) **from those unlocks in the browser's zone** with the shared helpers
(`unlockDay`, `dayOf`, `streaks.ts`): a pure util `src/utils/wrapYear.ts`, tested. This is reading stored data, not
computing on a read against a platform.

Comparisons compare people, so they are computed **ahead, in UTC** (`utcDay`), over every snapshot, and only for a
figure with **at least 20 players** (else the screen is skipped). Never naming anyone.

### When it is built

- **The year closes at 24 December 23:59 in the player's zone**, which the server does not know. The first zones reach
  25 December at **24 December 10:00 UTC** (UTC+14). So:
  - **pass 1, 24 December 10:00 UTC**: every player with a linked platform; the snapshot cuts unlocks at 25 December
    00:00 UTC+14;
  - **pass 2, 25 December 12:00 UTC** (when the last zone, UTC−12, has reached the 25th): rebuilds the snapshots of
    players **who have not opened their wrap yet**, with unlocks up to 25 December 00:00 UTC−12; the page then drops
    the unlocks after 24 December in the player's own zone. A player who opened it early keeps what they saw.
  - `ponytail:` two fixed passes; a per-player zone stored with the account would allow one exact pass if this ever
    matters.
- Comparisons: a third step after each pass, over all snapshots of the year.
- The job is a cron route (`src/app/api/cron/wrap/route.ts`, `CRON_SECRET` like the others), resumable (a player at a
  time, a `built_at` per row), so a timeout picks up where it stopped. RA reads stay at the raYear pace.
- **An admin "build now"** for one player (the owner tests on pre long before 24 December) and for everyone (a dry run
  on pre with real data).

### Tables (`migrations/051_wrap.sql`, additive)

```sql
CREATE TABLE IF NOT EXISTS wrap_snapshots (
  user_id    INTEGER  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year       SMALLINT NOT NULL,
  data       JSONB    NOT NULL,     -- the snapshot (shape: src/types/wrap.ts, with its own version number)
  built_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  story_seen_at TIMESTAMPTZ,        -- the story was seen: later visits open the page
  PRIMARY KEY (user_id, year)
);
```

One row per player and year: a natural cap. Gone with the account. `/privacy` says it (nine languages).

## The archetype

A short closed list, each with a rule over the snapshot, checked in order, the first that holds wins; a fallback that
always holds. Names gender-neutral in the nine languages (a noun for the style, never "cazador/cazadora"):

| Archetype (es) | Rule (draft, tune on real data in slice 1) |
|---|---|
| Coleccionismo de platinos | 3+ completions this year and completions ≥ 15 % of games played |
| Alma retro | ≥ 70 % of the year's unlocks on RA |
| Exploración | 25+ games played and completions < 5 % of them |
| Madrugada | ≥ 40 % of unlocks between 00:00 and 06:00 (local: computed in the browser) |
| Constancia | longest streak ≥ 60 days |
| Fidelidad | one game ≥ 40 % of the year's hours or unlocks |
| Todoterreno | three platforms each with ≥ 15 % of the unlocks |
| A tu ritmo (fallback) | always |

The night one depends on the zone, so the archetype is chosen in the browser from the snapshot (pure,
`src/utils/wrapArchetype.ts`, tested). The share image may carry it.

## The year's colour and the top bar entry

**Decided (the owner, 2026-11-21; canvas pages [Entrada](https://claude.ai/artifact/P4EH6b81mF7NUKNytkUc4o#page-entrada)
and [v5.1 en Hielo](https://claude.ai/artifact/P4EH6b81mF7NUKNytkUc4o#page-hielo)):**

- **Each year has a colour pair** in a gradient (every single hue is already a streak tier or a platform).
  `WRAP_YEARS` in `src/utils/wrap.ts`, one row per year: the pair, the ink on dark themes, the ink on light themes and
  the window (25 December to 6 January). `themes.test.ts` checks both inks on every theme's ground (AA).

  | Year | Name | Pair | Ink on dark | Ink on light |
  |---|---|---|---|---|
  | 2026 | Hielo | `#6ff0de` → `#a9b6ff` | `#8ff3e5` | `#1d706e` (was `#1f7a78`) |
  | 2027 | Aurora | `#ff6fae` → `#ffb070` | `#ff8fbf` | `#b8336f` |
  | 2028 | Oro | `#f3d58c` → `#d4a24a` | `#f3d58c` | `#865e15` (was `#8a6116`) |
  | 2029 | Atardecer | `#ffc46b` → `#e86bff` | `#ffc46b` | `#8a4fa0` |
  | 2030 | Lima | `#d6f56b` → `#6bf0b4` | `#d6f56b` | `#4d6b12` |
  | 2031 | Sandía | `#ff8a80` → `#7cf0b8` | `#ff9d94` | `#a8362c` |

- **The wrap is tinted with its year's pair**: wherever v5.1 uses the accent (kickers, the "[X] %" of comparisons, the
  mark, the story's progress bar, the primary buttons' mark, the share image's kicker), the year's ink; where there is
  a filled strip or mark, the gradient. Platform and streak colours stay their own.
- **The top bar entry is concept A, "El sello"**: a slanted "Tu 2026" tag beside the level and the streak (a player's
  own mark, so it leans), framed with the gradient (1.5 px), the ink for its text, a pulsing dot in the first colour
  until the wrap is seen (still under reduced motion); on a phone a compact "2026" tag before the streak. It links to
  `/wrap/2026`. The home banner: framed with the gradient, kicker "Tu año en CheevoVault", the title in the display
  italic, the year's figures, five covers of the year, "Ver tu año" (primary) / "Volver a tu año" once seen, and
  "Ahora no" (hides it for the session). Both only from 25 December to 6 January in the browser's zone.

## The share image

`next/og` (`ImageResponse`, bundled with Next), 1080×1920 as `V5-imagen`, from the snapshot plus the picks (query
params validated against a closed list). The route checks the session: only the owner of the wrap can make it.
Fonts: the app's display font loaded as a file for `ImageResponse`. Nothing private ("achievements to get") is in the
snapshot at all.

## Slices (one agent each, Sonnet; reviewed with screenshots between slices)

1. **Snapshot and job.** `src/types/wrap.ts`, `migrations/051`, the builder per platform (pure transforms in
   `src/utils/wrap*.ts`, the reads in `src/lib/wrapBuild.ts`), the cron route with both passes, the comparisons step,
   the admin "build now". `/privacy`. Tests: the builder per platform with fixtures, hidden games, Xbox for non-admins,
   a player with one platform, a player who joined in November. **No UI.** Ends with the owner's own snapshot built on
   pre and checked against the canvas's figures (2,102 unlocks to 20 November; RA 1,613, PSN 379, Steam 110).
2. **The page** (`/wrap/[year]`, lazy route, outside the year's other pages' bundles): every block of the page board
   from the snapshot, `wrapYear.ts` and `wrapArchetype.ts`, its composed skeleton, entrances (`.enter-rise` /
   `EnterOnView`), 390 / 1280 / 1440 / 2560 and the handhelds, nine languages. Read route
   `GET /api/wrap/[year]` (`requireSession`, the snapshot only, 404 `wrap-not-ready` before it exists).
3. **The story**: the same blocks one screen at a time, the curtain between acts (`lookTransition` rules; Framer only
   where the welcome uses it), keyboard, swipe, reduced motion (a fade), checked in Firefox; `story_seen_at` written on
   the last screen or "skip", `POST /api/wrap/[year]/seen`.
4. **The share image** (built 2026-11-22, see Slice 4): the picks dialog (`Modal`, `Checkbox`), the `next/og` route, the download and the Web Share
   API where the browser has it.
5. **The way in** (after its canvas round): the home banner and the top bar entry with the year's frame, both by date
   in the browser's zone; the profile link after 6 January.

Slices 1 → 2 → 3 in order; 4 after 2; 5 after its canvas round. Aim: slices 1-2 by 5 December, 3-4 by 15 December,
5 by 20 December, a full run on pre with real data by 22 December.

## Watch out

- **Hours start on the day #208 reaches production.** The 2026 wrap's "por horas" screens cover about the last month.
  Say it on screen in plain words ("Desde el 21 de noviembre", from the first row's date) rather than hide it; skip a
  "Más jugados" with fewer than 3 games with hours.
- RA reads for every player in one night: the job reads one player at a time at raYear's pace and reuses its cache.
  Measure on pre (`scripts/measure-api-calls.js`).
- PSN: store only. An unverified PSN still shows in the player's own wrap (it is their data) but never in comparisons
  or Vault Points (`vaultGate`).
- The snapshot carries no username, ids or keys beyond the user's own row key, and nothing from "achievements to get".
- A change to the snapshot's shape bumps its version; the page refuses an older version and the job rebuilds it.

## Slice 2 notes (2026-11-21)

- **The light inks of 2026 and 2028 are a step darker** than first measured (`#1f7a78` → `#1d706e`, `#8a6116` → `#865e15`): the plan's ratios were taken on white, and on the light themes' ground (`#e5e7eb`) they were 4.12 and 4.46. `themes.test.ts` now holds every year's ink to AA on every theme.
- **The page's acts follow the plan's table**: your year, your games, your pace (best day and months, streak, by hour, the calendar, the first and the last, the rarest), each platform, your place (comparisons, Vault Points, the archetype), then the end. The canvas's page board put the first and the last and the rarest in other acts; the plan's table was followed.
- **The first and the last** showed their game (cover, name, day) in version 1; version 2 keeps the achievement's title and badge (Slice 2b).
- **Not in the snapshot, so not on the page**: each platform's own streak (the canvas drew it). RA's RetroRatio and true points and Steam's average rarity and perfect count arrived with version 2 (Slice 2b).
- The wrap root takes the year's ink as its accent (`.wrap-root`), so the library's pieces wear it; see `docs/design-system.md` → The annual wrap's year colour.

## Slice 2b: a richer snapshot and a preview (2026-11-22)

- **`WRAP_VERSION` 2.** The snapshot now keeps what the first design drew and version 1 could not: `named` (title and badge of the
  first and last five unlocks of the window, keyed `unlockName` = `source:gameId:key`; the page picks its own first and last after
  its zone trim and falls back to the game when a name is missing; Steam's names come from its schema, the other platforms already
  have them), `ra.truePoints` and `ra.retroRatio` (hardcore points, the true points they weigh, and the ratio: RA's own measure of
  difficulty; softcore earns no true points), `steam.avgRarity` (mean global % over the year's unlocks whose % is known, read for
  the 30 busiest games, the same bound as the rarest) and `steam.perfect` (Steam games made perfect in the year). The page shows
  them: the first and the last with the achievement's badge and title, "Points and RetroRatio" in the RA chapter, "In numbers"
  in the Steam chapter. Version 1 rows are refused as not ready and the job rebuilds them.
- **Preview mode (`WRAP_PREVIEW=true`)**, to try the page before 24 December. Off unless set (`src/lib/wrapMode.ts`); keep it off in
  production until December. While on: `GET /api/wrap/[year]` adds `preview: true` to its `404 wrap-not-ready`, and the page's
  not-ready state offers "Prepare my wrap now"; `POST /api/wrap/[year]/build` (`requireSession`, the session's own account only)
  builds the snapshot with the cut at **now** as **pass 0** and keeps it, answering counts. Errors are codes: `403 wrap-preview-off`,
  `400 invalid-year`, `429 too-many` (`reserveAttempt('wrap-build')`, 3 an hour; a refusal, `nothing-linked` and a real snapshot
  already kept do not count), `409 nothing-linked`, `409 wrap-already-built`, `503 wrap-unavailable` (every platform failed, retryable).
  A pass-0 snapshot shows a notice at the top ("Preview with your data up to <day>, the real one is made on 24 December").
- **A preview never blocks the real ones** (`wrapStore.ts`): `nextWrapPlayer` never counts a pass-0 row as current, so pass 1 and pass 2
  rebuild it even if its story was seen; a real save over a pass-0 row resets `story_seen_at` to NULL (the real story shows once
  in December); the "never overwrite a seen story" guard applies only to rows of pass 1 or 2; a preview replaces only another
  preview, never a real snapshot.
- `fetchWithRetry` now carries a 4xx's JSON body on the error (`body`) and `useRetryingRead` exposes it (`errorBody`): that is how
  the page learns the 404's `preview` flag.

## Slice 3: the story (2026-11-22)

- **When it shows.** `WrapPage` opens the story full screen while the snapshot's `storySeenAt` is null (a preview follows the same rule); once
  it is seen the page opens, with "Watch the story again" in its top (`onReplay`), which marks nothing. Lazy (`next/dynamic`, `loading: () => null`).
- **Marking it seen.** `POST /api/wrap/[year]/seen` (`requireSession`, the session's own row, `markWrapStorySeen`: `story_seen_at = now()` only
  while NULL, idempotent, `404 wrap-not-ready` with no row, `400 invalid-year`). `useWrapSeen` sends it once, when the player reaches the end
  screen or leaves (Skip, Escape, "See your whole year"), never on a replay. A failure is logged and a 5xx or network error tried once more;
  the player never sees it (the story simply opens again next time).
- **Screens are the page's blocks, one at a time.** `utils/wrapStory.ts` (`storyScreens(view)`) lists them in the page's order from the same view
  model, each only when its data is there; `WrapStoryScreen` draws the block itself inside `WrapStoryContext`, which makes `WrapBlock` skip its card
  (surface and padding): a figure is never drawn twice. The intro is `WrapPageHero`, the end `WrapEnd` with "See your whole year" under it
  (its `children` slot is where slice 4's share goes). `WrapPlatform` was split so each ranked list (`wrap-ra-top`, `wrap-played`) is a block of its own.
- **Moving.** `useWrapStory` (index, direction, curtain), `useStoryInput` (arrows, Space and Enter go on unless a control has the focus, Escape leaves,
  swipe sideways), two real half-screen buttons (`tabIndex -1`) for taps, and the bar's labelled previous and next. The bar is a floating pill bar
  (`wrap-story-bar`) of the acts the story has, `aria-current="step"` plus the mark; the header (`wrap-story-header`) has a segment per screen in
  `bg-wrap-gradient` and "Skip". A polite live region says "n of N" and the screen's main figure (`wrapStoryLabels.ts`).
- **Motion.** The welcome's curtain itself (`WelcomeCurtain`, same 2.2 s and swap at 1.1 s, `CURTAIN_MS` / `CURTAIN_SWAP_MS` from `useWelcomeSteps`),
  given an `accent` prop because it sits on body outside `.wrap-root`; it passes when the act or the platform changes. Inside an act a screen
  slides in (`.enter-slide` / `.enter-slide-back`, globals.css; under reduced motion the token is 0 and it is a 200 ms fade, no curtain, no count-up).
  The act's (or platform's) name drifts behind (`WrapStory.module.css`, still under reduced motion).
- **Tint.** The stage takes `--wrap-a` at 10 % over the ground, a chapter's screens their platform's colour at 18 %, and the two game-of-the-year
  screens the cover's own tint (`useImageTint`, none with the flat game card style, as `GameCardBackdrop`).
- **Sizes.** While it is open the root font size is 100 / 120 / 140 % (below 1536 px / from 1536 / from 2200, as the welcome) times `--wrap-fit`;
  `useStoryFit` steps that down 1, 0.9, 0.8, 0.7 until the stage no longer scrolls (measured before paint, DOM only). If even 0.7 overflows
  (a very short handheld), the stage takes the pointer (`data-overflow`) and scrolls.
- **Deviations from the canvas.** (1) A story screen is the page's block without its card, not the canvas's bespoke layout per type: the canvas
  drew each screen twice (story and page) and the plan says never a second implementation. (2) The order is the page's (rhythm before the
  platforms, the first and last and the rarest in the rhythm act), as the plan's table says, not the canvas's (platforms before rhythm). (3) No day-by-day
  calendar screen (the canvas has none either). (4) The curtain's marks are an act number or a platform logo; the canvas's "Compartir tu año" is slice 4.
  (5) The bar's acts are the page's five; the intro belongs to the first and the end to the last, as in the canvas.

## Slice 5: the way in (2026-11-22)

Built from the approved canvas (concept A only; `Entrada` pages of the wrap canvas).

- **When it shows.** `wrapWindowOpen(now, zone)` (`src/utils/wrapEntry.ts`, tested at the edges, the year rollover, the zone and the
  years with no pair): 25 December of a year to the whole of 6 January, in the **browser's** zone, using `WrapYear.opens` and
  `closes`. `wrapEntryYear` adds the preview: with `WRAP_PREVIEW` on, the year being lived also counts. Outside it
  `useWrapEntryYear` is `null` and **no request is made at all** (the header and the home read nothing).
- **The light read.** `GET /api/wrap/[year]/status` gives `{ ready, seen, preview, figures? }`: `requireSession()`, database only,
  `readWrapStatus` (`lib/wrapStore.ts`) takes the three counts and the five games with the most unlocks out of the snapshot's JSON
  in SQL, never the snapshot; `ready: false` is a 200 (the entry just does not show). `figures.covers` are `{ source, id, console, art }`
  (not bare URLs: `WrapCover` resolves each platform's cover and keeps its ratio).
- **One reader, shared.** `WrapEntryProvider` (`context/WrapEntryContext.tsx`, inside `MainProviders`) calls `useWrapStatus` once for the
  seal, the banner and the account link, and reads again when the player leaves `/wrap/*` (so the dot stops and the button says
  "Back to your year" without a reload). **Preview reaches the client as a prop**: the main layout is dynamic already, so it passes
  `wrapPreviewOn()` to `MainProviders` (`wrapPreview`). No public env var, no `headers()`.
- **The seal** (`components/wrap-entry/wrap-seal/`): a real link to `/wrap/{year}`, `SLANT_PLATE` twice (the year's gradient 1.5 px, then a
  card), text in the year's ink, a pulsing dot until seen (`motion-reduce:animate-none`: still under reduced motion), "Your 2026" from
  `sm`, "2026" alone below it. It sets the year's colours itself (`.wrap-root` + `wrapStyle`). `relative tap-target`. Placed before the level
  tag, so the right cluster grows leftwards and nothing else moves.
- **The banner** (`wrap-entry-banner/`): above the home's content in `MainPage` and `MainPageWithoutRa` (never on someone else's page), framed by the
  gradient, kicker, display-italic title, the figures as one sentence, five covers (`WrapCoverStrip`), the primary button and "Not now"
  (sessionStorage `wrap-banner-dismissed:{year}`, the account untouched). A skeleton holds its room while the status is read; with
  nothing to show it takes none. `enter-card`.
- **After 6 January**: `WrapAccountLink`, a secondary `Button` "Your {year}" in the account page's identity card, in the row with "Change
  password" and "Sign out". It reads the latest year's status itself (`useWrapAccountLink`, `wrapLatestYear`) only on that page, or takes
  the provider's answer inside the window. **It is an addition to a built card: the owner should look at it** (a canvas round if they
  want it elsewhere).
- **Not in the canvas**: the banner's sentence has the note "until 6 January, then on your account page" (the canvas said "on your profile").

## Slice 4: the share image (2026-11-22)

- **The route.** `GET /api/wrap/[year]/image?picks=&tz=&lang=` (`requireSession`, the session's own snapshot, `404 wrap-not-ready`, `400 invalid-year` / `invalid-tz`,
  a retryable `500 upstream`): a 1080 x 1920 PNG, `Cache-Control: private, max-age=300`. `picks` is validated against `SHARE_PICKS`
  (`utils/wrapShare.ts`: unknown dropped, none left = the defaults, four blocks at most); `tz` is the browser's zone (`isTimeZone`) for the days; `lang` picks the texts.
  Every figure is the server's: the client sends only what to show and its zone.
- **What it draws.** `utils/wrapShareContent.ts` turns the view and the picks into data (kicker, title, covers, blocks); `lib/wrapShareImage.tsx` lays it
  out (flexbox only, fixed colours: no theme on the server; both files are in the guard's `OWN_COLOURS`); `lib/wrapShareAssets.ts` loads the fonts and
  covers. Picks: achievements, game, finished, streak, rarest, platforms, ra, psn, steam, archetype and `name` (the username as the title; otherwise "My year in
  achievements"). Defaults: achievements, game, finished, streak, name. Nothing private is in the snapshot, and nothing but the title, figures and public art is on the image.
- **The dialog.** `components/wrap-share/` (`WrapShareButton` lazy-loads `WrapShareDialog`; `WrapSharePicks`, `WrapSharePreview`) over `hooks/useWrapShare.ts`.
  Opened from the story's end and the page's end card. A dialog over the story owns the keys and swipes (`useStoryInput`).
- **Fonts and covers fail soft.** See the worklog entry of 2026-11-22 for the decisions (Google Fonts at request time, a Noto face for ru and ja, covers fetched by the route
  as data URIs and read for their size).

## Left to decide

- Whether the archetype's thresholds hold on real data (slice 1 prints the distribution on pre).
