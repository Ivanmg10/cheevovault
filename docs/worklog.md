# Worklog

What each working session did, so the next one (a person or an agent) starts
with the context instead of rediscovering it. **Newest first.** `git log` says
*what* changed; this says *why*, what was tried and dropped, and what is still
open.

## How to write an entry

Add it at the top, before your last commit (so it ships in the same PR).
Keep it short — a few lines per heading; leave out a heading with nothing in it.

```md
## YYYY-MM-DD — <short title> (`<branch>`)

**Did** — what changed, at the level of features or files, not every line.
**Why** — the problem or the user's request.
**Decisions** — choices made and the reason; what was rejected and why.
**Open** — what is left, known bugs, follow-ups, things to check on the preview.
**Watch out** — anything surprising the next person would trip on.
```

Merges never conflict on this file: `.gitattributes` gives it git's `union` driver,
which keeps both branches' entries. It can drop the `---` between two entries
or put them in either order; that is cosmetic, fix it if you see it.

Facts that must keep holding go in `CLAUDE.md` (a rule every task obeys) or the
area doc it links to, not here; an entry can say "added X to docs/social.md".

**Archive at each release:** once a release reaches `main`, move the entries older
than it to `archive/worklog-<from>-to-<to>.md` (the first cut is
`archive/worklog-2026-09-to-11.md`, everything before v1.7.0).

---

## 2026-12-19 — Local launcher and mock switcher (#256) (`fix/256-local-launcher-and-mocks`)

**Did** — Added [the local launcher](local-dev.md), automatic mock sign-in, a persona menu,
more varied libraries and rankings, and local art for the image proxy. In `dev-workflow`
(`29667f0`), `/build` now runs the launcher once at task end and its `codex exec` invocation
drops the redundant sandbox flag because `--approve-for-me` already implies workspace-write.

**Why** — An agent shell could leave Next holding a port after its workers died. The app
and mock also competed for the same Next lock. Detached servers now use separate output folders.

**Decisions** — Built A v3, border 1 (ring and halo), with a colour per persona. Keep the
menu to five accounts plus Signed out. Eight more profiles populate the rankings.
Stop and restart close the Windows console too. Missing Steam sizes reuse art for the
same app. Other unresolved images on known hosts return 404.

**Review fixes** — Use http://127.0.0.1:3100 for the mock and http://localhost:3000 for
the app. Browsers share cookies across ports on the same host, so separate hosts keep
mock sign-in from replacing the app's session. Windows listener detection now checks
the foreign address instead of the translated TCP state.

**QA** — On 2026-12-19 two launcher runs left exactly two windows. A different worktree's
server on :3000 restarted from this folder. `--stop` freed :3000, :3100 and :54329.
Any route on :3100 opened as `ivanxmarine` and switching needed no password. The production
build contained no persona data. It emitted the pill chunk, but only `NEXT_PUBLIC_MOCK=1`
loads it and the production persona list is empty.

**Open** — Killing Turbopack workers did not reproduce the original “Jest worker encountered”
failure because Next recovered on its own. Unit tests cover detection of that response.

**Hardcore ring** — RA's recent unlocks send `HardcoreMode` as the number `1`, while
`MainPageProfileRaAchievements` compares with the string `'1'`, so with real data the
yellow hardcore ring never shows (the owner prefers it that way). The mock sent `'1'` and drew
a thick ring clipped on the left; it now sends the number, like RA. If the ring is ever wanted,
fix the comparison and give the list room for it (its box clips 4 px outside the badge).

**Pictures guaranteed** — the 16 mock pictures are now versioned in `scripts/mock/avatars/` (the owner
decided on 2026-12-19, knowing the repo is public and they are copyrighted characters; the earlier
"stay local" rule is gone, and with it the main-checkout lookup). `start.mjs` stops with the list of
missing pictures (every persona but `nuevo`, plus `platform-ra/steam/psn/xbox`), and `mock.test.js`
checks the folder has them all. Game art was already versioned and tested
(`mock.test.js`: every catalog URL in the manifest, every file present). Checked 2026-12-19 on :3100:
the 62 distinct images of the home and rankings all load.

**Watch out** — A new persona needs its picture in `scripts/mock/avatars/` or the mock will not start.
A shell `MOCK_AVATARS_DIR` replaces the folder. The mock redirects `localhost` to `127.0.0.1` before mounting the persona hook.
Use `--coverage=false` for focused Jest runs because thresholds are global.

---

## 2026-12-19 — Home collection platform filter (#241)

**Did** — Enabled the existing "Your numbers" buttons in `MainPageCollection` and added section-specific
status text in all nine languages. Tests cover toggling Steam, chip changes and the closest PSN games.

**Why** — The home page now offers the same filtering as `/coleccion` within its Collection section.

**Decisions** — Filter before limiting the shelf and closest games so older matches can fill the available
places. Keep the totals and reorder dialog global. The chips over both grids come from one helper, `perfectFilterOptions`
(`src/utils/perfectGames.ts`), instead of a copy in `CollectionGrid` and `CollectionAllGames`.

---

## 2026-12-19 — #241 collection filter, deep toasts, copies count whole (`feat/241-collection-filter-toasts-copies`)

**Did** — The "Your numbers" platform tiles on `/coleccion` filter the whole page (`CollectionNumbersTile`, state in
`CollectionPage`, `useCollectionData(platform)`; a `role="status"` line "Only X across the page / Show all"; the home's
strip has no buttons). Toasts are a card in the tone's deep shade (`--color-success-deep` / `--color-danger-deep` /
`--color-on-deep`, `themes.test.ts` checks AA), text only, and 10 s when they carry an action
(WCAG 2.2.1). Vault Points: `stackFactors` is gone, every copy of a game counts whole; migration `056` rebuilds
`score_periods` and drops `score_games.stack_factor`. MainHeader's type-to-search ignores Space, which used to open
search instead of pressing the focused button, site-wide.

**Why** — Issue #241 (the owner's three points). The Space bug turned up in QA of the tiles.

**Decisions** — Canvas https://claude.ai/artifact/YTZSjLAT9Qo7Ei9ME8nZBk (private): toast v4 "profundo"; v5's solid "!" was built, then dropped on the real screen for text only (the owner),
collection A v2 (tiles keep their bars and counts; the pressed one gets the accent ring and the "/"). `RULES_VERSION`
not bumped (the owner). The deep shades are relative oklch (L x0.55; chroma x0.55 green, x0.8 red): a `color-mix`
with black turned the red brown. "Show all" is the library's quiet button, not the canvas's accent link.

**Open** — Run `056` on pre when this reaches `develop`, on production only after the release is on `main`
(production code reads the column until then; run early, every ranking read answers 500).

**Watch out** — `056` rebuilds every user's weeks and months in SQL, the same rule as `rebuildPeriods`; checked on the
mock (0 differences over 161 periods). Inactive users are not refreshed, so without that rebuild their periods kept
the old factor.

---

## 2026-12-19 — #242 round 5

**Did** — Centred the production showcase cards on home and public profiles. Each card shows its own
64 px badge, name, game link and earned date. Removed selection and the shared detail line.

**Why** — The owner preferred production's tile to the v3 proposals and wanted the text easier to scan.

**Decisions** — Reserve two lines for each name to align the footers. Keep the five fixed places, dashed
empty buttons and hover, focus, drag and touch editing controls on home. Public profiles omit gaps.
Then, on the owner's word, the tiles stand 32 px apart from `sm` (`sm:gap-x-8` in `SHELF`; 12 px was too tight).

**Watch out** — The sortable list uses `display: contents`. Apply `SLOT` to each sortable `li` so its
mobile percentage resolves against the shelf and the drag target covers the whole tile.

---

## 2026-12-19 — #242 round 4

**Did** — Added five fixed showcase places across the API, home shelf and picker. Kept the public
shelf compact, centered 64 px badges and removed the group link caption while keeping hover feedback.

**Why** — The owner wanted to choose a precise destination even with earlier gaps and avoid enlarged badges.

**Decisions** — Places are `showcase_achievements.position` 0..4 (`showcaseSlots` in `src/utils/showcase.ts` draws them;
an out-of-range or repeated position falls into the next free place). POST takes an optional `position`, else the lowest
free place; PUT takes `{ slots }` (five ids or nulls). The picker selects one place at a time (ring in `text-main`) and a pick
lands there. A hidden game's achievement keeps its place: drawn empty, moved aside when another is dragged onto it, replaced
when that place is filled. No `(user_id, position)` unique index: two tabs filling one place at once share it and the second
is drawn in the next free place (a non-deferrable index would refuse PUT's swaps).

**Open** — axe `label-content-name-mismatch` on the picker's disabled "In the showcase" tiles (`aria-label` "Title · En la
vitrina"), older than this round; for #251.

**Watch out** — Migration 055 was applied to pre and prod on 2026-12-19, ahead of the code. Running it again would
collapse intentional gaps. The mock loads it automatically before seeding.

---

## 2026-12-19 — #242 round 3 (`feat/242-home-pins-showcase-groups`)

**Did** — Reduced showcase badges, revealed controls on hover and focus, added picker replacements,
restored the group list beside the selected group and remembered the Stats & Activity tab during navigation.

**Why** — The owner saw pixelated badges and wanted quicker edits, the previous group layout and a way
to return to the same section.

**Decisions** — A full shelf has its own picker button. Only matched slots are replaced. Group creation
selects and refreshes after initial games. Own and visitor tabs live separately in memory until reload
(`useRememberedSection`, a module-level map: never storage). With a mouse the "Edit showcase" toggle is hidden
(`pointer-fine:hidden`); touch screens keep it. The picker's taken places are toggles named "Replace «title»" in both states.

**Watch out** — QA in the mock (Chromium 1600/2560/390/1280×800 touch, Firefox 1600): a replace kept its position
after a reload; client navigation away and back kept Groups, a reload went to Overview. With two groups the list's
"New group" tile stretches to fill the card's height (the old layout, rows sharing the height).

Built by: Codex implemented; lead reviewed, relabelled the tray toggles and ran the QA.

---

## 2026-12-18 — Home and public profile, #242 round 2 (`feat/242-home-pins-showcase-groups`)

**Did** — After trying the first version, the owner chose showcase C. `ShowcaseShelf` shares the selection,
detail and skeleton across both pages. Only the owner can reveal the reorder and remove controls.
Recently played keeps a screen-reader heading and gives the rows the space. Group covers auto-fill from
7rem above phone widths. Opening or closing a pinned game scrolls back to the section.

**Why** — The owner's four notes after trying round 1 on localhost: no "Recently played" title (rows a bit taller
instead), showcase C rather than B, smaller group covers, and the page following a pinned game when it opens.

**Decisions** — Both recent lists cover the same area, including accounts without RA; the title stays as an `sr-only`
h2. The scroll margin accounts for the sticky tabs below lg, their larger touch targets and the header scrolling away
on short screens. A removed showcase item moves the pick to the last slot (`useWhenChanged`), it does not jump back
when the slot is refilled. `showcase.featured` is gone and `showcase.hint` is back to its pre-#242 text.

**Watch out** — On a touch screen the grip in edit mode has a 44 px box that covers the badge's corner; it only shows
while editing. QA (mock, Chromium 390/800×450/1280×800/1600/2560 and Firefox 1600): no new axe findings.

Built by: Codex implemented; lead reviewed, fixed the shelf's setState in render and ran the QA.

---

## 2026-12-18 — Home: pinned games in one place, a featured showcase, groups as tabs (`feat/242-home-pins-showcase-groups`)

**Did** — #242, from the canvas the owner approved (pins **B**, showcase **B**, groups **A v2**; `docs/designs.md`).
Pinned games live only in Stats & Activity's Pinned tab: `MainViewContext` and `main-view-toggle/` are gone, the home's
left column is always Recently played, and `MainPagePinnedGames` became the tab's card (the old `-section-games` and
`-game-tile` folders deleted). The showcase's first item is featured (`showcase-tile/showcaseLayout.ts`: `SHOWCASE_GRID`,
`showcaseSlot`; `ShowcaseTile featured`), on the home and the public profile alike. Groups are one card: `Tabs` with
each group's %, `MainPageGroupsNew` (create), "View all groups"; the group's header is one link to its page (the
edit pencil sits beside it, never inside), covers in 4/6/8/12 columns, "Add games" once as the last tile.
Also the home's `sr-only` h1 (`T.mainPage.homeTitle`) and the daily chart without `aria-hidden` (the #251 axe findings).

**Why** — The owner's request in #242: pinned games were in two places, the showcase was five equal tiles that broke at
390 px, and the groups section was a feature plus a list that said the same thing twice.

**Decisions** — Pinned panels mount hidden at idle, but the games card only mounts once the Pinned tab was opened
(`seen` in `MainPageCharts`, `gamesReady`): each RA row reads `getGameProgression`, and the idle preload would have
paid it on every home visit. "Featured" is position 0, no column. After Codex's review: the group tabs control a real
`tabpanel`, the pencil and the showcase ✕ are `tap-target`, the group counts go through `toLocaleString(lang)`, and
creating a group refreshes the list. QA moved two things: on a phone the group name wraps to two lines (it was cut to
"Weekend pi…") and at `uhd` the covers are 12 columns (8 made RA's 96 px icons 272 px).

**Open** — Creating the *first* group with initial games can show it empty until a reload: the feature mounts and reads
the group before the games are added (it did before #242 too). axe still reports, outside this change: a `<main>`
inside the layout's `<main>`, `label-content-name-mismatch` on the header's streak and settings and on Recently
played's toggles, and on the public profile the `dl` of preferences and `text-psn` contrast.

**Watch out** — An arbitrary `min-[…px]:` loses to `xl:` in Tailwind v4 (it sorts first): use `uhd:` for 2560.
The Playwright MCP browser sent no mouse or keyboard events this session; QA ran from a script with
`~/.dev-workflow/tools`' Playwright and `scripts/mock/playwright-art.mjs`.

Built by: lead (Opus) spec, canvas, brief, review and QA; Codex implemented and did the first review; OpenCode explored.

---

## 2026-12-18 — Mock accounts: short names, own passwords, platform pictures in any browser (`fix/249-mock-accounts`)

**Did** — #249 follow-up. The personas lose the `mock_` prefix (`nuevo`, `ivanxmarine`, `vacio`, `fallos`, `amigo`); all use
the password `1234` but `ivanxmarine` (`marine2001`), and its home is the classic layout, as the owner asked. `start.mjs` copies `ivanxmarine`'s four platform pictures from
`scripts/mock/avatars/` to `public/mock-avatars/` (gitignored), and the fixtures point at them, so a normal browser shows
them; before, they were fictional platform URLs only Playwright's `routeArt` answered.

**Decisions** — RA sends `UserPic` as a path and `raImageUrl` (`src/utils/raAssets.ts`) put RA's host in front of
anything, so the mock could not serve it. It now passes a whole `http(s)://` URL as it is (the owner's OK; RA never sends
one, so production is unchanged), and the RA mock serves `/mock-avatars/platform-ra.webp` on the mock host.

**Watch out** — local avatar files follow the names: `ivanxmarine.webp`, not `mock_completo.webp`. These passwords
exist only in the in-memory mock; `fetch-preload.js` still refuses a non-local database.

---

## 2026-12-18 — Mock environment: the app signed in, offline, with fake data (`chore/249-mock-env`)

**Did** — #249. `npm run dev:mock` (`scripts/mock/start.mjs`) starts an in-memory PGlite (`@electric-sql/pglite` 0.6.3 and
`-socket` 0.3.4, devDependencies) on 127.0.0.1:54329, applies `scripts/mock/base-schema.sql` and all 53 migrations, seeds
13 personas (`seed.mjs`, password `mock-password-1`: `mock_nuevo`, `mock_completo` (admin, RA + Steam + verified PSN +
Xbox), `mock_vacio`, `mock_fallos` (RA 500, Steam 503, PSN never synced), `mock_amigo`, 8 ranking profiles) and runs
`next dev` on :3100 with `fetch-preload.js` in `NODE_OPTIONS`. The preload refuses to start unless both `DATABASE_URL` and
`PREVIEW_DATABASE_URL` are local, and answers RA, Steam, OpenXBL, IGDB and Twitch from `platforms/*.js` and `fixtures/`;
every other server fetch (Sony, Resend, Telegram…) is blocked and logged. `playwright-art.mjs` (`routeArt`) serves the
cached art (`scripts/mock/art/`, 5.5 MB, refreshed by hand with `fetch-art.mjs`, the sign-in's art wall included) and
aborts every other non-local request, so audits run offline. Nothing under `src/` changed. README has the section.

**Why** — the onboarding audit (#246) could only see signed-out screens: pre is a copy of real data and there was no
local database, so signed-in QA was blocked.

**Decisions** — The owner chose the recent games (Sly 2 PS5, KOTOR II, Pokémon Ruby, Crazy Taxi DC, AoE II DE, Skate 3)
and that `mock_completo` is the admin (no separate `mock_admin`). Sly 2's 35 trophies are real: read once, read-only, from
pre's shared `psn_games` / `psn_trophies` (game data, no user data) into `fixtures/psn-sly2.json`, with the owner's OK.
Avatars are the owner's images and stay **local only** (`scripts/mock/avatars/` is gitignored: the repo is public and they
are copyrighted stills and photos); the seed loads `<username>.webp` as an uploaded avatar, and `platform-*.webp` are
`mock_completo`'s platform pictures, served only through `routeArt`. The pg pool is forced to one connection in the
preload: PGlite has one unnamed portal, and a pool of five interleaved parameterized queries.

**Open** — `mock_fallos` keeps its skeletons past 45 s while the app retries the 503s, and its header streak reads "0 d"
after `/api/me/streak` answers 502; `/design` logs a hydration mismatch. App findings for the signed-in audit, not mock bugs.

**Watch out** — `base-schema.sql` is rebuilt from the code, not production's DDL. The seed copies `raKeyHash`'s
derivation (`src/lib/raKey.ts` imports through `@/`, which plain Node does not resolve); keep the two in step. `next dev`
writes an `AGENTS.md` on start; do not commit it from this branch.

---

## 2026-12-18 — Onboarding baseline on develop (#246, `Ivanmg10/246`)

**Did** — read-only review of `develop` (762cf15e): docs, code audit, browser QA, a map of every screen and a polish
audit. Doc changes the owner approved: the #239 and #240 plans moved to `archive/` (both merged, #245 and #247) with
their links; `designs.md` says both are in `develop`; `roadmap.md` drops the "three feats" item (collection and wrap
shipped in 1.9.0) and keeps trayectoria (#170) as **parked by the owner**; README's scripts table gains `npx tsc
--noEmit`, `demo-personas.mjs` and `measure-api-calls.js`; a short `AGENTS.md` points Codex to `CLAUDE.md` and the
docs index (`next dev` appends its managed block there, expected).
**Why** — #246: know what is covered before planning new fixes or design work.
**Decisions** — signed-in screens were not looked at in a browser: no local Postgres or Docker, and pre's database
is a copy of real data, which the issue rules out. The owner chose to cover them from code, tests and earlier canvases
(option A). The QA server ran with an unreachable database and no platform keys. No code changed.
**Open** — no issues were opened; the backlog is the owner's to file. Top items: login reports a database outage as
wrong credentials (`authOptions.ts` throws, `LoginUserForm` maps every error to `invalidCredentials`); light themes
fail AA on level colours (3.4–3.9:1, not in `themes.test.ts`) and on the accent over its tint on `--bg-main` (4.02:1;
the test only checks `--bg-card`); `/authPage` puts the form below the fold at 760×360 and 800×450 (no `short:`).
Also: an undo toast lasts 4 s (`useGroupPage.ts:205`); pins appear in two places (evidence for #242); axe findings on
the landing (label in name, scroll regions without focus, two navs with one name) and no `<main>` on the auth pages;
65 route answers carry a sentence, not a code; `CLAUDE.md` and `accounts.md` miss `admin/unlock` as the second
`requireAdminRole()` exception; README does not mention the annual wrap; `roadmap.md` does not have #244's order yet.
Not done here: a fixture environment for signed-in QA (the main blocker), Firefox, real touch. #170 still shows as
closed on GitHub, and #244's table still has #240 as todo.
**Watch out** — `npm run lint` in a checkout with `.playwright-mcp/` or `.audit/` fails on those folders (eslint
ignores neither); CI is clean. `package-lock.json` still says 1.8.4: the pre-commit hook only syncs `package.json`.

---

## 2026-12-17 — Game page: achievements mosaic, screenshots at their size, missables block (`feat/240-game-mosaic-images-missables`)

**Did** — #240 ([plan](archive/game-page-mosaic-plan.md), canvas in [designs](designs.md)). The achievements card of the four
game pages gets a table / mosaic switch (`AchievementViewToggle`, at the end of the toolbar, stored per browser as
`game-achievement-layout`, table by default). The mosaic is the platform's own grid adapter, called by the shell
through a `mosaic` render prop with `BadgeGridOverrides` (`onSelect`, `figure`, `sections`, `anchor`,
`highlighted`), so the filters, search, order, the detail window and its pin are the table's. Under "all" it groups
unearned, then earned, each with a `CountHead`; under each 56 px badge the platform's figure (`mosaicFigure`: RA points
in hardcore/softcore, Xbox gamerscore, Steam/PSN rarity). The hero's screenshots show at most at their real size,
centred in their column, without the blurred copy. RA's missables fold above the toolbar with a danger
`CountHead` and `ListRow look="card"` rows with `MissableCorner`. New library pieces:
`CountHead`, `MissableCorner`, `ListRow look="card"`, `BadgeGrid` at 56 px with a figure. Texts in the nine languages
(`gameInfoTable.view*`, `missablesHead`; `missableText` and `plurals.missableCount` removed).
Polish pilot (owner, 18 Dec): missables fold in version B: light red fill, 2 px border (then muted to `ring-danger/45`, the full red was too bright), chevron, the icons in the closed head; cards fit on phones.
Polish block 1 (owner, 18 Dec): the 56 px mosaic rows are a grid of 56 px columns spread edge to edge (version A); no empty strip at the right.
Polish block 2 (owner, 18 Dec): with the mosaic saved, the game page loads as mosaic tiles (as many as the page knows, else 60), version B; compare pages keep the table skeleton.
**Why** — The owner wanted to see the whole set at a glance as on the home, the small consoles' screenshots were
upscaled and blurred, and the missables sentence read as AI copy.
**Decisions** — The owner, on the canvas (v2 row): mosaic B with C's figures, screenshots A centred, missables A2 with
the mosaic's head and no sentence; table by default, choice local to the browser, same toolbar, a tap opens the detail.
The lead: group heads reuse `filterUnearned` / `filterEarned`; non-RA earned figures in `text-text-main`; the switch is
icons-only on a phone; the skeleton stays table-shaped. After the review:
a deep link (`#trophy-2`) lands on its badge in the mosaic too; the reveal eye over a secret badge is hidden on touch
screens (`hover:none`), so a tap opens the detail instead of the spoiler (reveal from the table view there); a grid
driven by the table does not read the pins again.
**The owner, 2026-12-18** — The missables fold starts closed. The hero's `#missables` link opens it, and closing it
clears the fragment. Equal-height cards give the title and description one line each. If either is cut, hover or
keyboard focus shows both in full.
**Built by** — Codex (tasks 1-3 and the review fixes), OpenCode explored, the lead wrote spec, canvas and brief.
**Open** — The mosaic has no skeleton of its own (the table's shows while loading). Check on the real screen at 390,
1280×800, ~800×450 and 2560 px, in Firefox too.
**Watch out** — `BadgeGrid` with `onSelect` draws no detail of its own: the caller owns it. Passing `grid` to an
adapter turns off PSN's DLC folds and RA's missable note (the shell supplies its own).

---

## 2026-12-17 — Home overview: four figures, the heatmap by width, the pills hover, a lost session (`feat/239-home-overview`)

**Did** — #239 ([plan](archive/home-overview-239-plan.md)). `MainPageProfileRa` centres the connect link in the whole empty column.
`MainPageCharts` and the home skeleton lost the title and its placeholder. The library's game calendar shares the new
heatmap sizing. The pressable `Figure` row is on `/design`. In `authOptions.ts`, the browser's `session` callback uses
only `sessionFromToken`. The server logs a failed RA key read and keeps the session without the key.
**Why** — RA could show a fifth figure and equally wide heatmaps could have different cell sizes. A lost session
left a home of zeros. The `jwt` callback survived a database blip, but the unguarded `loadUser(token.id)` for the RA key
could leave `/api/auth/session` answering without a session on tab focus (5a, [accounts](accounts.md#sessions)).
**Decisions** —
- Four figures per platform. On your RA card Total playtime is fourth and RetroRatio follows Global Rank when available.
  Someone else's grid keeps RetroRatio (the owner, 2026-12-17).
- With zero hours, keep `formatPlaytime`'s “0 min” (the owner, 2026-12-17).
- Remove “Stats and Activity” but keep `T.cards.statsActivity` as the section's `aria-label` (the owner, 2026-12-17).
- Heatmap C. Width adds weeks up to a year, then grows the square cells from 12 to 28 px to fill the card in
  Classic and Portada alike (the owner, 2026-12-17).
- Period pills C. Hover and keyboard focus light the mark and leave the background clear (the owner, 2026-12-17).
- Hold the skeleton while `useSessionRecovery` reads once more. If the session returns, reload at most once a minute
  per tab. Otherwise go to sign-in with `router.replace('/authPage')` (the owner, 2026-12-17).
- Leave D out. More than a year of history is a separate issue if wanted (the owner, 2026-12-17).
- Round 2, from the owner's screenshots at 1747×920 (the owner, 2026-12-17). The heatmap is always a whole year, as on
  GitHub: cells 17–28 px by width, scrolling sideways from today when the year does not fit (17 so 1920 px fits without
  scrolling). Recently played is unchanged: natural-height rows (6, or
  6 to 12 filling the column) were built and rejected by the owner the same day (a blank card on a tall screen, or the
  whole top row growing). More room above the period pills (`pt-8`, `fit:pt-5`).
  "Global rank #N" and "RetroRatio 2,88" never break inside.

**Open** — On a desktop under 1000 px tall the feed's rows still stretch to a taller profile column (the owner's first
round-2 complaint); both fixes tried were rejected, so it needs a design round. 5a was not reproduced live. Production logs remain unchecked. For the owner's localhost review the lead
still needs to check both layouts in a browser at 390 px, 1280×800, 800×450, 760×360 and 2560 px, including Firefox.
**Watch out** — At `xl` the heatmap sets the Overview row's height. The daily chart fills it (`xl:[contain:size]`).
`homeFit` remembers the profile height for the skeleton. `--home-fit-trim`, `MAX_TRIM`, `FIT_MAX_CELL` and `FIT_SCREEN`
are gone. A long profile can leave a little to scroll on a tall desktop instead of shrinking the heatmap.
The heatmap's scroller is `contain: inline-size`, or the
year's width would widen its column.

---

## 2026-12-11 — Release v1.9.0 prepared (`chore/merge-main-into-develop-7`)

**Did** — merged `main` (v1.8.5) into `develop` and bumped to 1.9.0 for the `develop` → `main` PR (#228, #229, #235).
Milestone added to `docs/releases.md`.
**Decisions** — a minor: two new pages. Migrations `051`–`054` are already in production; `WRAP_PREVIEW` is not set there.
**Open** — the release must reach `main` before the wrap's first cron pass (24 December). Production has no
`TELEGRAM_CHAT_ID`, `PSN_SECRET_KEY` nor `PSN_STATUS_TOKEN` (already so before this release).

---

## 2026-12-10 — Zoom on the plane of covers (`feat/230-activity-best-period-hours`)

**Did** — new library piece `ui/RangeSlider` (two native range inputs on one track; thumbs named and read out in words, faint marks; specimen on `/design`, guard rule `rangeInput`). `ui/CoverScatter` has it under the plane: the thumbs pick a stretch of the hours (on the plane's own square-root scale, so unzoomed the marks stand under the covers), the plane shows only the covers in it with both axes refitted, the axis's ends say the stretch, and "see all" beside the axis's name goes back. `xMax: string` became `xFormat(x)`; new prop `zoom` (three words). The card remounts the plane on a platform switch (`key`), so the zoom starts over. Three keys in `T.cards` (nine languages).
**Why** — the owner: covers piled in one spot (mostly few hours, few achievements) could not be told apart; picked the range bar over wheel zoom and click-a-cluster (2026-12-10).
**Decisions** — "see all" sits in the axis row, its margins keeping the row's height: inside the plane it hid the cover at the top right, and a row that grew would move the slider under a dragging thumb. The 12-cover cap stays.
**Open** — check the thumbs by touch on the handhelds and in Firefox (`::-moz-range-thumb` is written, not yet looked at).

---

## 2026-12-10 — Activity: every platform at once, and tooltips with more data (`feat/230-activity-best-period-hours`)

**Did** — the Activity tab no longer reads the platform selector (`MainPageCharts` drops `useMainPlatform`). `loadBestPeriods` answers totals across platforms (`{ day, week, month, recent }`, two queries summed in SQL, the best picked in JS; the newest wins a tie); `recentStarts` / `RECENT_COUNT` moved to `utils/periodRange.ts` (client code must not import `lib/`). `usePeriodPicker(linked, xboxYear)` asks RA, Steam and PSN in parallel and opens one list. `useGameHours()` takes every platform; `MainPageGamesScatter` has a quiet `SegmentedControl` (xs, outline: All / RA / Steam / PSN, only with two or more linked); `MainPageTopGames` lost its `platform` prop. Tooltips: `ui/RecordBars` takes `hit(i)` (each bar a `ChartTip`, a button when it opens its period), `ui/PaceChart` takes `day(i)` (a hit column per day with a guide and both months' dots), the habits bars are `ChartTip`s (weekday: count, share, active days, per active day, busiest hour; hour: count, share, busiest weekday; `playHabits` adds `byDayHour` and `activeDays`), the month figures say both ranges and the change. 16 new keys in `T.cards` (nine languages).
**Why** — the owner: "this cannot depend on the platform selector, every platform is seen and counted here; at most a subtle switch in most achievements / hours", and more data on hover, above all in habits and this month vs the last.
**Decisions** — the period list is built in the browser from the per-platform route (unchanged) rather than a new all-platforms route. The habits and month figures drop `data-tip-bounds`: bounded, the tooltip covered the bars it described. A bar with 0 points is a picture, not a button. The habits tooltips sit **beside** the bar (`ChartTip side`: right, or left when it does not fit, centred on the column, 16 px off): above, the pointer covered them (the owner).
**Open** — same checks as the entry below (handhelds, Firefox). Looked at locally at 2560 only.
**Watch out** — `PaceChart`'s hit columns keep their look on an inner span: `ChartHits`' dim rule sets the hits' own opacity and would override an `opacity-0` on them.

---

## 2026-12-10 — Activity tab redesigned: pace line, record bars, a plane of covers (`feat/230-activity-best-period-hours`)

**Did** — built the owner's pick from the canvas of 2026-12-10 (`docs/designs.md`: B v3 with proposal 2), same sections, Gaming habits untouched. New library pieces with specimens on `/design`: `ui/PaceChart` (this month added up day by day over last month's whole line; `utils/activityInsights.monthPace`), `ui/RecordBars` (a record against its recent periods, on `DataBar`), `ui/CoverScatter` (covers on a plane, square-root scales). `ChartTip` takes `href` (the hit is a link) and `style`. `loadBestPeriods` / `GET /api/me/best-periods` add `recent` per platform (last 30 UTC days from `score_games`, 16 weeks and 12 months from `score_periods`, same gates). `MainPageMonthCompare` = sentence + pace line + display figures; `MainPageBestPeriodRow` one line per record, one accent (tones and icons gone); new `main-page-games-scatter` card replaces Most achievements + Most hours for the owner (`MainPageTopHours` deleted, its matching moved to `hooks/useGameHours`); `MainPageRarest` a shelf of eight tiles (`main-page-rarest-tile`). 18 new keys in `T.cards` (nine languages); six keys of the old hours card removed.
**Why** — the owner wanted the Activity tab to look better without new sections, and chose the scatter "with a good hover on the games".
**Decisions** — the hover: the cover grows (1.25) and rings in the accent, dashed guides run to both axes (cut by the plane), the others dim through `ChartTip`'s own rule, and the tooltip shows cover, console, achievements, hours and per hour; a cover opens its game. A visitor and Xbox (no hours per day) get `MainPageTopGames` in the scatter's place. The plane pads its edges in px (26), not %, so a cover at the top is never cut when the row is short. At most 12 covers (past that they hide each other), chosen by the larger of each game's share of achievements and of hours. Rarest tiles are two columns on a phone (three left a hole with eight).
**Open** — no `uiGuard` rule for the three pieces yet (nothing hand-drawn to refuse so far). The `best-period` colour tokens are now used only by the catalogue's colour list. Check on the preview at 1280x800, 800x450, 760x360 and in Firefox (looked at locally at 2560 and 390 only).
**Watch out** — screenshots that answer the app's writes with `{}` crash `VaultFillProvider` (`fillProgress` reads `status.platforms`): abort the writes instead.

---

## 2026-11-29 — Activity: best performance in Vault Points, most hours, the admin's PSN strip (`feat/230-activity-best-period-hours`)

**Did** — the home's Activity section (#230), from the canvas of 2026-11-28 (`docs/designs.md`; plan: `docs/activity-plan.md`).
Server (earlier commits of the branch): `lib/bestPeriods.ts` + `GET /api/me/best-periods` (best day, week and month per platform from `score_periods` / `score_games`, all history), `utils/periodRange.ts`, `lib/periodAchievements.ts` + `GET /api/me/period-achievements` (a period's list: RA through `raCache`, Steam and PSN from the DB), `loadPlaytimeWindow` + `lib/recentHours.ts` + `GET /api/me/recent-hours`, `lib/psnAdminAlerts.ts` + `GET /api/admin/psn/alerts`.
Client: `MainPageBestPeriod` rewritten (Vault Points figures, a click lists the period's achievements; hooks `useBestPeriods`, `usePeriodAchievements`, `usePeriodPicker`), new `MainPageTopHours` (hooks `useRecentHours`), `MainPageTopGames` takes `platform`, `MainPageCharts` re-gridded; **deleted** the Activity diary and Abandoned (`MainPageJournal`, `MainPageJournalDay`, `MainPageAbandoned`, `useGamesInProgressPreview`, `GET /api/getGamesLastPlayed`, `activityJournal`, `getBestMonth` and their keys in the nine languages). New library piece `ui/AlertStrip` (with its `/design` specimen and a guard rule) used by `psn-admin-alert/PsnAdminAlert`, mounted in `(main)/layout.tsx`; `AdminPanel` takes `initialTab` and `UserIdentityCard` opens it on PlayStation for `/user?admin=psn`.
**Why** — "best performance" read only 60 days and RA points; it now says what scored (the rankings' own numbers). The two journals were not read. The owner wants to know before an NPSSO dies or an account is quarantined, from any page.
**Decisions** — a click on a period always lists its achievements (RA is cached on the server, so a second click does not call RA again). Xbox periods older than the loaded year are not buttons. PSN not verified: the card shows `PsnUnverifiedLine`. The warning's route uses `requireAdminRole()`, not `requireAdmin(req)`: the unlock cookie lives 15 minutes and only on `/api/admin`, so behind it the strip would almost never show (documented exception in `CLAUDE.md` and `docs/accounts.md`); it answers labels, kinds and days only. The strip is closed per set of problems (`localStorage`, a fingerprint), so a new problem shows it again.
**Open** — look at the preview at 390, 1280x800, 800x450, 760x360 and 2560, and in Firefox. The week and month dialogs group by the reader's local day while the period is UTC (the day dialog got `utc`); a week at the edge can show a day that the reader's calendar calls the next week. PSN still syncing answers 202 on a period's list: the hook retries in the background, so the row stays busy for a while.
**Watch out** — a profile of another player (`/user/<name>`) renders `MainPageCharts` too, and `/api/me/*` is the viewer's own: there the Best performance and Most hours cards are left out (`visitor`) and Habits and the lists take the room, rather than show the viewer's numbers as theirs. `MainPageBestPeriodAchievements` is not called "...Modal" because `uiGuard` refuses a static import named so. `uiGuard`'s `alertStrip` rule allows `NavigationProgress` (a 2 px bar, not a warning).

---

## 2026-11-28 — Collection hero on a cover wall, the wrap banner's year in big (`feat/171-collection`)

**Did** — from the banner canvas (`docs/designs.md`, 2026-11-28): the `/coleccion` hero is now the owner's pick **A, a wall of the player's finished games' covers** (`cover-wall/CoverWall`, the old wrap banner's wall made general: accent tint, no wrap gradient; art from `utils/coverArt.wallArt`, in the player's order), the title, the figures and the latest 100 %'s link on the left; its skeleton redrawn; the strip of the latest five and the key `collectionPage.latest` removed. Because the wall is now the collection's, the **wrap banner** got a new picture, **Wrap 1 "El año gigante"** (`wrap-entry/wrap-banner-year/WrapBannerYear`): the year in display italic, huge, its digits an SVG clip filled with the year's covers and tinted with its pair, an outline in the pair; the title is now short in the nine languages ("Ya está aquí", the year read first by a screen reader, hidden); `BANNER_PANEL` is a row from lg, its skeleton holds the picture's box (`BANNER_YEAR`). `WrapBannerWall`, `useCoverTint`/`useCoverSrc` and `CollectionHeroBackdrop` (the blurred-cover and tint attempts of the same day) are gone.
**Why** — the owner did not like the blurred-cover banner, liked the wall (A), and asked that the wrap not clash with it.
**Decisions** — the wall is the collection's, the year in big is the wrap's: two banners, two looks. No fake data in the SVG: without art the digits are the pair alone.
**Open** — the owner checks both on the preview; the wrap banner only shows from 25 December (or with `WRAP_PREVIEW`), so on 2026-11-28 it was checked locally with the date fixed to 26 December and the status answer faked in the browser (nothing written). The wrap's own pages did not change.
**Watch out** — the year's SVG has a margin all round (`viewBox="0 40 640 270"`, text from x=20 to 620): the italic 6 overhangs its advance and the outline is 3 px, and both were cut in the first version (the owner saw it at 2560 px). The banner is about 255 px tall at 1440 and 2560 (the picture is `clamp(18rem, 32vw, 30rem)` wide).
**Watch out (the year)** — the wrap banner's year is an SVG `<text>` with `textLength`: it needs the display font loaded to look right, and its cover tiles are the first 12 to 32 of `status.figures.covers` dealt in turn.

---

## 2026-11-28 — Collection hero figures a size smaller (`feat/171-collection`)

**Did** — `Figure look="display"` gets `compact` (the same display italic, number `clamp(1.75rem, 2.6vw, 2.75rem)`); the collection hero's figures use it.
**Why** — the owner found the numbers too big and asked whether to put them in chips.
**Decisions** — kept them free, no chips: the blurred ground already carries the card, and a box per number would add four shapes over it. Chips remain a one-line change if the owner prefers them.

---

## 2026-11-28 — Collection hero on the blurred cover, figures on the right (`feat/171-collection`)

**Did** — the `/coleccion` banner now rests on the latest 100 %'s cover, blurred (`collection-hero-backdrop/CollectionHeroBackdrop`, fed by `useCoverSrc`), and the figures and the latest game's link moved to the right, where the sharp cover was. Replaces the cover-colour wash made earlier the same day (`useCoverTint` removed). Skeleton redrawn to the new boxes.
**Why** — the owner asked for the cover as the card's background and the figures where the picture was. This is a deliberate exception to "the game card's look is a flat tint, never the blurred art": it is the owner's choice for this banner only; game cards keep `GameCardBackdrop`.
**Decisions** — a veil of `bg-card` (85 % left to 15 % right) over the picture keeps text contrast in every theme; the picture fades in on load, and until then (or if it never comes) the accent wash shows.
**Open** — look at it in a light theme and on the handhelds (Steam Deck 1280×800, ~800×450) on the preview.

---

## 2026-11-28 — Collection hero takes the cover's colour (`feat/171-collection`)

**Did** — the `/coleccion` banner's wash now comes from the latest 100 %'s cover (`useCoverTint`, over the existing `useImageTint`: RA box art then icon, Steam's portrait, PSN's own art), strongest where the cover melts in and a breath at the text's corner. It fades in once read; a cover with no colour of its own gets the accent; with nothing at 100 % yet the hero keeps the accent wash.
**Why** — the owner asked that the banner's colour follow the game on it (Jak 3 as the example).
**Decisions** — only the wash changes; text, figures and the accent kicker keep the theme's colours, so contrast (`themes.test.ts`) is untouched. `HERO_WASH` stays for the other heroes.
**Watch out** — an RA game reads its icon first and its box art when that comes, so the colour can shift once.

---

## 2026-11-28 — Collection page: copy round 2, titles and labels (`feat/171-collection`)

**Did** — every title and label of `/coleccion` rewritten in the nine languages, after round 1 had only covered the descriptive lines: chart titles ("Tu día de la semana", "Horas hasta el 100 %", "Tus 100 % más difíciles", "Plataforma por año", "Meses con más 100 %", "Edad del juego"…), the latest-100 % title and badge, and new `collectionPage.heroFigures` (Terminados / En hardcore / En PlayStation) for the hero's big figures, which no longer borrow `T.achievement.hardcore` or a plural.
**Why** — the owner said the texts did not convince them and asked for the whole screen, titles included.
**Decisions** — figure labels are one short phrase each so the three read the same; the hero reads them from `heroFigures`, never built from other keys.
**Open** — ja `charts.age.title` ("age of the game when finished") was the least sure translation; de `heroFigures.total` could also be "Fertig".

---

## 2026-11-28 — The collection page's copy, reviewed (`feat/171-collection`)

**Did** — An antislop and copy pass over `T.collectionPage` (the owner: the texts did not convince them). 22 strings in nine
languages: the lines that explained the obvious or boasted ("El orgullo: lo que casi nadie termina", "Para una app de
RetroAchievements…", "Tus temporadas: el calendario dice cuándo, esto dice qué meses te tiran") now say what the chart
shows; the notes "De 3 de tus 4 juegos: los que tienen…" are "Año de salida conocido en 3 de 4 juegos."; the empty states
no longer promise in the future ("Saldrá cuando…") but say what is missing; "Lo normal en ti" is "Lo habitual", "El que más
tiempo llevó" is "El más largo", the calendar's title is "Calendario de tus 100 %". Spanish and English by hand, the other
seven translated from them keeping each file's register. The charts' titles, the figures' labels and the tooltips were left alone.

---

## 2026-11-28 — The collection: "hardest" says it is being worked out; the hour chart's title (`feat/171-collection`)

**Did** — "Lo más difícil que has acabado" used to show a quiet "it will show when…" while the difficulty of the finished
games was still being filled in (migration 054, a few score passes), which read as a card that never loads. It now keeps
its boxes (skeleton) with a `role="status"` line saying the difficulty is being worked out and will show in a few
minutes (`CollectionChart`'s new `calculating` prop; the old text stays only for an account with no finished games). The
hour chart's title "A qué hora lo cierras" (a question, owner: "no me parece muy adecuado") is "La hora de tus 100 %" in
the nine languages.

---

## 2026-11-28 — Collection: hours until the 100 % and a difficulty that compares platforms (`feat/171-collection`, #171)

**Did** — Two charts of `/coleccion` fixed on the owner's decisions of 2026-11-28.
- *Hours of each 100 %* now shows the hours a game had **when it reached the 100 %**, not the lifetime total. New DB-only
  `GET /api/collection/hours` (`src/lib/collectionHours.ts`, `useCollectionHours`): the player's `playtime_days` rows (Steam and RA of
  finished, not hidden games; every PSN played title). `hoursAtFinish` / `minutesOnDay` / `hoursOf` (`utils/collectionCharts.ts`) take the latest
  row on or before the completion day; no row that early = **unknown**, and the chart says so (figure "Unknown", the note "we know the hours of N
  of your M games", an empty state that says new 100 % will fill it). RA's `useRaPlaytime` is no longer read by the charts.
- *The hardest you have finished* now orders by `score_games.hardness`, a new column (**migrations/054**, not applied by this branch): the Vault
  Points' own relative rarity, `log10(1 / rRel)` of the rarest earned achievement, from `scoreGame`'s own `rel` (no second formula). Written
  beside `rarest` by the score refresh (`GameScore.hardness`), NULL = not read, -1 = no rarity. The facts route answers
  `{ rarity, platinum, hardness }`; the bar follows hardness; the row keeps the real share; the tooltip says "N times rarer than the most common
  achievement of the game". Nine languages.
**Why** — A lifetime total counts hours played after the 100 %, and a trophy %, a Steam global % and an RA share are not comparable raw.
**Decisions** — Unknown, never estimated (the owner: "podríamos indicar que se desconoce"). Day strings are compared as they are (the player's local
completion day against the UTC day a row was read): a one-day ceiling at the edge. A row is dated by the day the app read the rise, so a game
played for days without opening the app reads a little low. `rarityPending` also marks a **finished** game with a rarity and no hardness (one
read fills both; unfinished games get theirs on their next read, no extra pass); migration 054 sets `hardness = -1` where `rarest = -1` already.
Hardness is not capped (the points cap difficulty at 1; the chart wants the order above it). No Vault Points number nor `RULES_VERSION` moved.
**Open** — Apply `migrations/054_collection_hardness.sql` to pre and prod **before** the code (the score refresh reads and writes the column).
The first refresh after it re-reads each finished game that has a rarity, at the platforms' pace, so the hardest card fills in over a few passes
("N of your M games have the data" meanwhile). The owner's account today shows hours only for games finished from 2026-11-21 (Steam, PSN) or
2026-11-22 (RA); older ones are unknown until new 100 % arrive.
**Watch out** — PSN `playtime_days` keys are played titles (`CUSA…`), not trophy sets: the page maps them with `playedAs`. Docs: `docs/collection-plan.md`,
`docs/architecture.md`, `docs/releases.md` (row 054), `docs/platforms/steam.md`, `psn.md`, `ra.md`.

---

## 2026-11-22 — Tooltips and motion on the collection's charts (`feat/171-collection`, #171)

**Did** — New library piece `ui/ChartTip` (+ `ChartHits`): every bar, row and calendar cell of `/coleccion` is a focusable hit with a tooltip on hover, focus and tap, kept inside its card (`data-tip-bounds` on `CollectionCard`) and the screen. Content (`collection-tip`, `-games`, `-platform`): hours chart = full title, platform, hours (`formatPlaytime`) and finish day; hardest = title, platform, share, "Platinum" (`T.psn.platinum`); hour slot = clock range (`formatHour`, new in `utils/dates.ts`), count, up to 3 games; console, month and calendar cell = count and up to 3 games (+N); age = bucket, count, games with release → finish year; year split = year and a swatch row per platform; weekday and "Por año" = name and count. The data utils carry what the tooltips need (`hourSlots.games`, `consolesOf` rows' `games`, `monthTotals.games`, `agesOf.games`, `hoursOf` day, `gamesOfMonth`). Motion: bars grow in once the chart is scrolled to, staggered (`--i`), the hovered bar brightens and the others dim (CSS only); consoles' figure and "Este año" count use `CountUp`. Catalogue specimen, design-system section, a `uiGuard` rule and tests added.
**Why** — The owner: "quiero hover en los gráficos con sus tooltips correspondientes pls, algo más de dinamismo".
**Decisions** — A new piece instead of `CursorTooltip` (pointer-placed): bars need a stable anchor, keyboard focus and card bounds. The chart containers went from `role="img"` to `role="group"` because focusable children inside an image are not reachable; each hit is the image. The dim is driven by `data-active` (state), not `:hover`, so touch and keyboard match. "+N" is the bare number (no string to translate).
**Open** — The hours chart has one tab stop per game (100+ possible): a roving tabindex would be kinder. Firefox not tried (CSS is opacity/filter/animation-play-state only).
**Watch out** — `.enter-wait` pauses `.enter-grow-*` animations (globals.css); a new chart must put its hits directly in `ChartHits` for the dim to work.

---

## 2026-11-22 — The collection in the top bar and in the site's frame (`feat/171-collection`, #171)

**Did** — "Colección" (`T.collectionPage.title`, already in the nine languages) is a link in the main bar between Siguiendo and Rankings (`MainHeader` and the phone's `MobileNavModal`, with `IconBooks`), active and `aria-current` on `/coleccion`. The page now has `/racha`'s frame (`flex flex-col gap-4 px-3 py-4 w-full mx-auto`, no 110rem cap), a hero with the shell of the streak's and following's (`rounded-card`, the ring, the accent's wash from the top left, the streak hero's padding) and no "Inicio" back link, and every card is the new `CollectionCard` (`SURFACE`, `p-5 sm:p-[1.375rem]`, `gap-4`, `h-full`) in place of `ChartCard`; card titles are `SectionHead size="lg"` like the streak's (`CollectionNumbers` got a `large` prop for it, the home keeps its own). The skeleton follows the same frame, hero shell and card.
**Why** — The owner: the page "no parece que vaya de la mano con las demás" (it was capped and its cards were the home's smaller radius).
**Decisions** — No shared page frame exists (`/racha` px-3, `/following` 98 % column, `/rankings` px-4 sm:px-8): took `/racha`'s, which the coordinator measured. `ChartCard` stays the home's card; the collection has its own because the radius and padding differ. From `lg` to `xl` (1024 to 1279 px) the bar's search shows only its icon (`aria-label` keeps its name): with one more link it was squeezed to 48 px and its text overlapped the streak tag (it was already 149 px and wrapping before).
**Open** — At 2560 the hero's text column keeps a tall blank between the figures and the strip, because the cover sets the height (`clamp(16rem,26vw,34rem)`); the same as before, not touched.
**Watch out** — Checked in the browser as the owner with every non-GET `/api` aborted and `/api/xbox/titles` fulfilled with `[]`.
## 2026-11-22 — Collection facts: rarity of every platform and release years (`feat/171-collection-facts`, #171)

**Did** — `migrations/053_collection_facts.sql`: `score_games.rarest` (REAL) and the shared `game_release` table (source, game id, year, checked_at). `scoreGame` returns `rarest` (the lowest rarity among the earned achievements with one, not softened), the score refresh writes it for RA, Steam, PSN and Xbox and reads a game once more while it is NULL (`rarityPending`, the idea of the RA hours backfill). Release years go into `game_release` (`src/lib/gameRelease.ts`) from reads that already happen: RA's `Released` in `raPlan.read()`, IGDB's year for PS3/Vita in the PSN enrichment's art step, IGDB's date on an Xbox game's details route; and from a new bounded Steam step (store `appdetails`, `filters=release_date`, at most 10 games a pass, in `refreshSource` after the writes). `loadCollectionFacts` answers the hardest per finished game for every platform (a PSN game keeps its platinum's rarity) and the years from `game_release` first, then the groups'. `hardestOf` now counts every platform; the notes of charts 2 and 8 and the "rarest" line say it in nine languages. Docs: ra.md, steam.md, psn.md, architecture.md, collection-plan.md, releases.md (053 "not applied yet").
**Why** — Slice 2 left chart 2 PlayStation-only and chart 8 at 1 game of 37; the owner wants both complete.
**Decisions** —
- **Sentinel, not a marker column:** `rarest` NULL = not read since 053 (pending); **-1 = read and no rarity known** (RULES_VERSION untouched: no number of the score changed). A write for a stand-in (provisional) is NULL, so it is read for real later. Readers use only values above 0. One column, no second "checked" flag, and a game with no rarity at all (Xbox 360, private Steam stats) is read once, not forever.
- **Backfill at the existing pace:** the first pass after 053 reads every scored game once more (Steam 8 at once, RA one per 300 ms, PSN from its store with no Sony call, Xbox 2 a pass). The fill state shows "reading" again meanwhile, as it did for the RA hours.
- `rarest` is the raw rarity, not RA's few-players softened one. It is the lowest among the achievements the player earned that have a rarity; a game whose earned achievements have none (Steam without global percentages, an Xbox 360 game) stores -1.
- **PS4/PS5 get no release year**: nothing already read carries it (Sony's trophy data has none; the Store page is a separate fetch). No call added, as asked; the age chart says "of N with a known year". Games a group's decade filter looked up still count (the groups' years are the fallback).
- Steam's store call: no key, `fetchSteam` (8 s deadline), 10 games a pass, kept forever; a failure leaves no row, a 429 ends the step, "no date" stores NULL and is asked again after 90 days. A permanently failing app takes one of the 10 slots each pass (`ponytail`: accepted, an attempt counter if it ever shows).
**Open** — Apply `migrations/053` to pre and prod **before** the code reaches them (the refresh selects and writes `rarest`; without the column every score pass fails). The first passes after it re-read each user's library: watch Steam's daily budget (`steamBudgetLow` already holds fills back) and RA's pace on pre. PS4/PS5 years would need the Store concept read (`psnReleaseYear`) added to a sync phase: ask first. Not checked against a live database (the SQL is checked by column name against the migrations, and mocked).
**Watch out** — `score_games` rows now carry `rarest` in the jsonb the upsert reads: a new field of `Write` must be added to the `jsonb_to_recordset` list too. `game_release.year` keeps a known year over a later "unknown" (COALESCE).

---

## 2026-11-22 — The collection page, slice 2: the charts (`feat/171-collection`, #171)

**Did** — Three review fixes: the hero's cover now fills its panel's height at its own ratio and its inner edge fades into the card through the mask (on the cover's own box, so the fade is on the picture, not the panel); the "This year" bars (`CollectionBars fill`), the weekday bars and the gaps card take the room the row gives them, so no card has a blank inside. Then the seven picked charts as one section "More about your collection" between the small cards and "All games" (`collection-charts/`, a card per chart over `collection-chart/CollectionChart`: title, big figure, drawing, line, "of N with data" note): 1 hours of each 100 % (bar per game in its platform colour, median, total), 2 the hardest finished (PlayStation), 3 the time of day (3 h slots), 4 by console, 5 every year by platform (stacked, upright), 6 months of the year, 8 the age of the game. Data: `utils/collectionCharts.ts` (pure, tested), `hooks/useCollectionCharts.ts`, `GET /api/collection/facts` (`lib/collectionFacts.ts`) + `useCollectionFacts`. `DataBar` got platform tones; `formatMonth` got `'name'`; `T.collectionPage.charts` in nine languages; the page skeleton has the section.
**Why** — #171 slice 2; the owner picked 1, 2, 3, 4, 5, 6 and 8 (not 7).
**Decisions** —
- **Chart 2 and 8 needed a read the libraries do not have, so a DB-only route** (no platform): PSN platinum rarity (else the rarest earned trophy) from the stored trophy lists, and release years from the player's groups (`release_year`). Steam and RA keep rarity per game nowhere (the Steam global percentages are a TTL cache, per-game schema reads would be new calls), so they are left out and the card's note says "PlayStation only for now". Chart 8 only has the games a group's decade filter already looked up (the owner's account: 1 of 37); the card says "of N with a known year" and fills up as groups look years up. RA `Released` / IGDB per finished game would be new reads: not done.
- Chart 1 is all the hours played (the platforms keep no hours up to the 100 %); RA's from `useRaPlaytime`, Xbox's only if the library has minutes (it has none yet).
- RA's colour in the platform charts is `--chart-2` (amber, as the activity line uses): its brand blue is too close to PlayStation's. The hardest card scales its bars to 10 % of players, so a rarer game has a shorter bar (as on the canvas).
- The two cards that wait on the facts / RA hours read keep their boxes (loading) and have their own retry; the page does not wait for them.
- Grid: 1 column, 2 from md, 4 from xl; seven cards, the last takes two columns so no row has a hole. Bar charts take the card's room (`fill`), rows spread.
**Open** — Chart 2 for Steam and RA, and chart 8 for most games, need data nobody stores per game: a sync of Steam's rarest achievement per finished game (`steam_unlocks` plus the cached global percentages) and of RA/IGDB release years would be a new storage and a new read (ask first). The age card's median is of the few games with a year. Not checked: the cards in the light themes and the round design, a screen reader on the real page.
**Watch out** — The facts route has no live-DB test (the SQL is checked against migrations/048, 023 and 003 by column name, and mocked); first look at pre. The dev Xbox library 502s now and then, which blurs the whole page through the page's `SectionFallback`; that is the existing slice-1 behaviour.

---

## 2026-11-22 — The collection page, slice 1 (`feat/171-collection`, #171)

**Did** — `/coleccion` (private, `noindex`, its title in the reader's language; `loading.tsx` with a composed skeleton): the hero (the latest 100 %
at its own ratio, fading into the text), the home's `CollectionNumbers`, a year by month calendar (a table), this year's pace with its projection and
a bar per year, "how your collection has grown" (the home's lazy line, a dot per month that gained, milestones ringed and listed, a tooltip with the
month, "+N in the month / total" and up to three games), the weekday, the longest gap and the month streak, "first to last", and all the games in
three ways (my order / by year / by month, a `SegmentedControl` kept as the synced `collection-view`). New: `utils/collectionStats.ts` (pure, 27 tests),
`formatMonth` in `utils/dates.ts`, `groupPerfectsByMonth`, `GET /api/collection/firsts` (`lib/collectionFirsts.ts`) + `useCollectionFirsts`,
`useCollectionData` (what the page reads, from the home's providers and `perfectGames.ts`: one rule for "finished"), `T.collectionPage` in nine
languages, `components/collection-page/` (one folder per block), and a "See all" on the home shelf (`CollectionShelf`).
**Why** — #171: the owner approved v4 "El ritmo"; this is its slice 1 (`docs/collection-plan.md`). Slice 2 (the seven picked charts) is not started.
**Decisions (where it differs from the canvas)** —
- **Hero:** the figures are games / hardcore / PlayStation / "In 2026" (Xbox only with Xbox games): "platinos" would need a platinum flag that `PerfectGame` lacks, and a
  PSN game counts as finished with its whole base set too. The picture is `GameCover` (natural ratio, never cropped) with a mask on its own box, from the left beside the text and from the top when stacked
  (a container query at 52rem), not a cover-fit photo.
- **Growth line:** `AchievementsLinePlot` grew `ticks`, `dotWhen` and `marks` and its `onPick` became optional, instead of a sibling chart. Its x is a calendar month (every month from the first game to
  today, true to time), not the canvas's continuous axis with steps; the milestones are the 10th, the 25th and every 50th (the canvas: 1, 10, 25, last), ringed on the line and said under it. Keyboard is recharts'
  own (arrow keys), plus an `sr-only` list of the months that gained; the canvas's hidden range input was not copied.
- **Calendar:** a real `<table>` (rows are years, columns months); a cell with games is a button that opens that year, one with none says so to a screen reader. Year buttons carry `tap-target` and the rows grow on touch screens.
- **"This year":** bare `Figure`s two by two (the canvas had rows with rules); a figure with nothing to say says "None yet" or "With two games", never a made-up number.
- **First to last:** the median of an even count is the mean of the two in the middle; the first day is a UTC day and the last the player's own, so a game of one local day can read 0 or 1 day, and a first day more than a day after the last (the dates disagree) leaves the game out. A game whose score holds only its completion bonus has first = last.
- **"Mi orden"** keeps the order modal (button "Sort"); a failed read of the order is the `SectionFallback`, as on the home.
- **See all** sits in the shelf's head, after the counts, as a quiet `Button` with a chevron; it is not drawn on someone else's profile (the page is private).
- The page waits for every linked platform's library (`libraryLoading`), so it lands whole; Steam keeps filling counts in the background afterwards, as on the home, so a 100 % can still appear after it landed.
**Open** — check on screen at 390, 1440, 2560 and the handhelds (1280x800, ~800x450, 760x360), with real data: the hero's fade (every theme, both designs), the calendar's width at 390 (cells ~16 px; 4 px spacing from sm), the growth line's ticks and tooltip placement,
and the cards sharing a row (calendar + this year; weekday, gaps, first-to-last) for blank inside. The new props of `AchievementsLinePlot` are not unit-tested (jsdom does not draw recharts); the growth test checks what it is given. Slice 2 (charts) next.
**Watch out** — the earlier commit `feat(collection): the numbers of the collection and its months` has a type error that the next commit fixes (`monthRun`). `formatMonth` is the one way to write "March 2026": lower-case it only mid-sentence.
`/api/collection/firsts` needs `score_games` to have been refreshed for the player (Vault Points' refresh); a player never scored has no first days and the card says it will show.

---

## 2026-11-22 — RA hours wherever the other platforms show a game's hours (`feat/172-annual-wrap`, #227)

**Did** — `useRaPlaytime` became a provider (`context/RaPlaytimeContext.tsx`, in `MainProviders` inside `HiddenGamesProvider`): one read of
`/api/ra/playtime` for the whole page, started by its first reader; `hooks/useRaPlaytime.ts` re-exports it plus `useRaGameMinutes(id)`. RA hours now
show in the home's recent feed row (`RaGameItem`, clock fact before the date), the category cards (`StatusGameItemLines`) and group cards
(`SortableItem`) on their points line (`GameCardLine` takes `minutes` and joins them with `Facts`, so no new line), and the "playing now" card
(`MainPageProfileRaGame`, console / hours). Docs: `docs/platforms/ra.md`, `docs/architecture.md`.
**Why** — The owner wants RA hours wherever Steam, PSN and Xbox show them (a PSN row read "33 h", an RA row none).
**Decisions** — A provider and not a hook per row: `fetchWithRetry` only dedupes requests in flight, so rows mounting at different moments would each
have asked. The provider sits above `SubjectProviders`, so the reader (`useRaPlaytime`) applies the `useSubject()` check itself. Skipped, because
the other platforms do not show hours there either: pinned rows, the library list rows and the expanded panels (Steam's stats swap points for hours).
Want-to-play cards have no hours line (never played). The AI export has no RA hours (it is not a screen).
**Watch out** — A card's points line now holds two facts when there are hours; if the owner finds it tight at 390 px it wraps (`flex-wrap`).

---

## 2026-11-22 — RetroAchievements play time: the game page, per day, the totals and the wrap (`feat/172-annual-wrap`, #227)

**Did** — RA's `UserTotalPlaytime` (seconds, checked on the owner's real answers) is now used. `raPlaytimeMinutes` (`utils/raPlaytime.ts`) is the one
place that knows the unit. `migrations/052_playtime_days_ra.sql` lets `playtime_days.source` be `'ra'` (**not applied yet: apply to pre and prod before
the code**; the table in `docs/releases.md` says so). Recorded by `raPlan` (the score refresh's per-game read) and by `/api/getGameProgression` (after
the answer, the session user's own), forgotten on unlinking RA (`unlinkPlatform`). Shown: a tile on the RA game page header and a fact in
`RaLibraryDetail` (nothing for 0 or missing), the collection's "Total play time" (`CollectionNumbers`, with a skeleton while the RA read is loading so the
number never jumps; `T.cards.playtimeSources` now names RetroAchievements) and a wide fifth figure on the RA profile stats card. `GET /api/ra/playtime`
(database only, own rows, `loadKnownPlaytime`) and `hooks/useRaPlaytime.ts` feed the last two. The wrap reads the `'ra'` rows (`loadHours`,
`raMinutes`), RA games carry `minutes`, and the RA chapter gets "Most played" (`played:ra` in `storyScreens`, `WrapPlayed` in `WrapPlatform`).
`T.privacy` says RA hours are kept per day, in nine languages.
**Why** — The owner wants RA hours in the wrap and the totals (2026-11-22); RA does give them, one game per call.
**Decisions** — No new RA call anywhere. Existing accounts are backfilled with the score refresh's own read: for RA only, a current game with no
`playtime_days` row is "pending" (`Candidate.needsRead`), so it is read once more at `PACE`; its baseline row (even 0 minutes) makes it done. If the
"which games have hours" query fails, nothing is re-read. Not in `wrapRa.ts` (its cache is per game, shared between users). No `WRAP_VERSION` bump:
`WrapGame.minutes` already existed. RA hours in the totals leave out the games the player hid; the known hours are only the viewer's own, so a public
profile never reads them (`useRaPlaytime` is off when `useSubject()` is set).
**Open** — Games with no unlock are never read by the score refresh, so they have no hours: the totals are close to complete, not exact (the owner
accepted it). RA hours of a game with hours but no unlock in the year are not in "Most played" (no title or art to name it). The hidden consoles are not
applied to the RA total (the rows have no console). While the backfill runs an existing account's fill status reads "reading" again. A game whose answer
has no `UserTotalPlaytime` would be re-read every pass (RA sends 0, so it should not happen).
**Watch out** — The wrap's RA hours of 2026 start from each game's first row (the backfill day for old accounts): a baseline is never played time, so
the page says "Hours are counted from ..." (`hoursSince` already includes RA's first day). The RA stats card gains a row for those with hours: the
owner reviews screenshots of it.

---

## 2026-11-22 — Slices 4 and 5 joined, the share image without Xbox (`feat/172-annual-wrap`)

**Did** — Merged `feat/172-wrap-entry` (slice 5: the top bar seal, the home banner, the account link) and
`feat/172-wrap-share` (slice 4: the share image and its dialog) into the wrap branch. Checked on the owner's localhost
with their real preview: the seal and banner at 1440 and 390, the status SQL on pre (2201 / 69 / 19, five covers), the
image at 1080 x 1920. The image is drawn from `withoutXbox(snapshot)`: it is made to be shown to others, and Xbox is shown
to nobody but admins.
**Open** — the owner to decide on the account page's "Tu 2026" button (an addition to a built card); a detailed review by
an agent in a few weeks; the PR into `develop` once the owner wants it live on pre.

---

## 2026-11-22 — The wrap's way in: the seal, the banner and the account link (`feat/172-wrap-entry`)

**Did** — Slice 5 of #172, from the approved canvas (concept A). `utils/wrapEntry.ts` (the window in the browser's zone), `GET /api/wrap/[year]/status`
(+ `readWrapStatus`: counts and five covers out of the snapshot's JSON in SQL), `useWrapStatus`, `useWrapEntryYear`, `WrapEntryProvider` (in
`MainProviders`), the seal in the top bar, the banner on the home (`MainPage`, `MainPageWithoutRa`), a "Your {year}" button in the account's
identity card for after 6 January, and `T.wrap.entry` in the nine languages. Tests for each piece; the uiGuard's pulse exception now lists the seal's dot.
**Why** — The wrap must be reachable from 25 December without the header ever reading the year or fetching outside the window.
**Decisions** — Preview reaches the client as a prop (`MainProviders wrapPreview`, from the dynamic main layout), not an env var or a request:
one variable, same value as the server's. One provider reads the status for all three readers (no double request); it reads again on leaving
`/wrap/*`. `figures.covers` are game refs, not URLs, so `WrapCover` keeps each platform's ratio. The seal is `SLANT_PLATE` twice (no skewed
element), so the text is upright by construction. On a phone the label is "2026" (the bar at 390 px has about 100 px spare: home, menu,
search, streak and avatar take the rest). Nothing is drawn while the status loads (the right cluster grows leftwards, nothing else moves);
the banner keeps a skeleton of its room instead.
**Open** — Where the after-window link lives is a call for the owner: it is in the account's identity card beside "Change password" and "Sign out" (an
addition to a built card, so worth a look or a canvas round). Not checked on screen (no data here): the owner should see it at 390, 1280x800, 800x450 and
760x360 with `WRAP_PREVIEW=true`. The status SQL has not run against a database (tests mock it): try it on pre.
**Watch out** — The status read detoasts the snapshot's jsonb inside Postgres (it never leaves it); it is one row by primary key. The window uses the
instant the page loaded: a tab left open across 25 December catches up at the next load.
## 2026-11-22 — The wrap's share image and its dialog, slice 4 (`feat/172-wrap-share`)

**Did** — `GET /api/wrap/[year]/image?picks=&tz=&lang=` draws a 1080 x 1920 PNG with `next/og` from the session's own snapshot,
as the approved canvas (`V5-imagen`, tinted Hielo) does: the kicker and the title (the username only when the `name` pick is
on), the covers of the year's games, up to four blocks (achievements with games played and new, game of the year, games at 100 %,
longest streak, rarest, by platform, RetroAchievements, PlayStation, Steam, the archetype) and `cheevovault.com` at the foot.
`picks` is a closed list (`SHARE_PICKS`): unknown values are dropped and none left means the defaults. `tz` (a bad one is
`400 invalid-tz`) lets the route count the streak's days with the page's own utils (`buildWrapView(snapshot, zone)`); `lang`
loads the texts server-side (`loadMessages`). The content is data first (`utils/wrapShareContent.ts`, tested); `lib/wrapShareImage.tsx`
only lays it out. The dialog (`components/wrap-share/`, a lazy `Modal` `md`, `useWrapShare`) has a tick per pick the wrap has data
for, a live preview of the route's own URL a moment after the last tick, "Download image" and, where `navigator.canShare({ files })`
allows it, "Share…". It opens from the story's end (primary, beside "See your whole year") and the page's end card. Nine languages
(`T.wrap.share`).
**Why** — Slice 4 of #172: the wrap is private, and this is how a player shares part of it on their terms.
**Decisions** — Fonts: Barlow 400/700 and Barlow Condensed 800 italic are fetched from Google Fonts at request time (the stylesheet
answers TrueType to a client with no browser agent) and kept in module scope; a failure drops them and the renderer's default draws.
Barlow has no Cyrillic or Japanese, so ru and ja add a Noto face cut to the text the image uses (`&text=`), fetched per image. Not
vendored: the docs vendor a file, but a request-time fetch with a fallback needs no tracing of a binary on Vercel. Covers and badges
are fetched by the route itself (image-proxy's host list, https, no redirect, 4 s, 2 MB), read for their real size from the PNG,
JPEG or GIF header and handed to the renderer as data URIs: a cover that fails is left out, never fails the image. RA covers are the
game's icon (the box art needs a client hook). The route draws the PNG before it answers (`arrayBuffer()`), so a drawing failure
is a retryable 500 and never a broken image. At most four blocks, enforced in the parser, the content and the dialog (a fifth box is
disabled; the last tick stays). `Cache-Control: private, max-age=300`. While a dialog is open over the story, `useStoryInput`
ignores the keys and the swipes: the dialog is rendered through React's tree, and the story's window listener would otherwise go
back under it (and unmount it).
**Deviations from the canvas** — The game block is a flat card, not tinted with the cover's own colour (the canvas had hand-picked
tints per game). The canvas's "Mi nombre" is the account's username (`session.user.name`). "Tu estilo" (the archetype) is new, off by
default (the owner's decision on the issue). The image's first-person texts ("My game of the year") are the six lines the canvas had; the
rest reuse the page's own keys. The preview is 10 rem wide in an `md` dialog: small, as the brief sized it; say if it should be bigger.
**Open** — A look at the dialog and the image on a real screen (390 and 2560 px, the handhelds) is still to do: the image was only
rendered here with a fixture. Whether the image should be offered after 6 January too is a slice 5 question (it is on the page's end card already).
**Watch out** — `next dev` rewrites `AGENTS.md`, which is not committed. The `SecurityFatalError` text the first build or dev run
prints is the known advisory: retry. Tests mock `next/og` (satori does not run in jsdom); the render itself was checked with a
throwaway route and real fonts and covers, in English, Spanish, Russian and Japanese.

---

## 2026-11-22 — The wrap's design approved for now (`feat/172-annual-wrap`)

**Did** — The owner reviewed their own preview (slices 1, 2, 2b, 3) on localhost and approves the design for now; an
agent will review it in detail in a few weeks. The streak plate's padding was uneven (the big figure's `pr-2` won over
the plate's right padding): `WRAP_BIG_TYPE` is the type alone, the plate has 0.3em on both sides.
**Open** — slice 4 (share image), slice 5 (the top bar seal and the home banner); the branch is not pushed.

---

## 2026-11-22 — The wrap: PSN completions, the year as title, a preview rebuild (`feat/172-annual-wrap`)

**Did** — The owner's preview showed 13 games at 100 % for 2026 against their 19 or 20, and "Tus primeros días" as the
title. PSN: `wrapPsn` called `withEnrichment` without the completion rule, so only games with DLC (whose base date is
stored in `completed_at`) counted; every platinum without DLC (dated by its last trophy, as `psnLibrary` does) was
missed: 1 of 8 in 2026. It now passes the stored dates as `psnLibrary` does, and its test runs the real
`withCompletion` (the mock that handed games back hid this). Steam (3) and RA (9) were checked against the database
and were right. The title is always "Tu {year}"; "since your first achievement" now shows only for a real newcomer
(nothing in the score played before the year), not for everyone's first wrap (`firstWrap`, added the day before, is
gone; `users` has no sign-up date). The preview notice offers "Rehacer con mis datos de hoy" (`Notice`'s action),
since a kept preview had no way to be made again.
**Watch out** — A build failure no longer spends one of the three hourly tries.
**Later the same day** — Xbox unlocks now take their game's consoles from the library (`xboxLibrary`, as
`useConsoleVisibility` does): the feed only says "Xbox", so a player who ticks only Xbox 360 still got Series
achievements (the owner's "The Ronin"). The story's "Terminados del todo" (owner: "soso") is the count big over the
year's covers going by in two rows, the landing's closing band (`CoverReel`, `WrapStoryReel`) tinted in the year's
colours; the dated list stays on the page.
Each platform's chapter now opens with its own "Terminados del todo en <plataforma>" (`WrapFinished` with `source`;
in the story a `platform-finished` screen after the chapter's title), so it is said exactly which games were
platinumed, mastered, completed or made perfect on each one.

---

## 2026-11-22 — Annual wrap: the story, slice 3 (`feat/172-annual-wrap`)

**Did** — The story of the wrap (#172): on `/wrap/[year]` the first visit (`storySeenAt` null, a preview too) opens it full screen, lazily, and the page
then opens every time, with "Watch the story again" in its top (marks nothing). `POST /api/wrap/[year]/seen` (`markWrapStorySeen`, `story_seen_at` only while
NULL, idempotent, `404 wrap-not-ready`) through `useWrapSeen` (once, at the end screen or on Skip / Escape / "See your whole year", never on a replay;
a failure is logged and a 5xx retried once). The story is `src/components/wrap-story/`: the page's blocks one at a time from the same view model
(`utils/wrapStory.ts` lists the screens, each only with its data), the welcome's curtain between acts and platforms (`WelcomeCurtain` got an `accent`
prop; same 2.2 s), `.enter-slide` inside an act, tap halves, swipe, arrows, Space/Enter, Escape, progress segments in the year's gradient, a floating
act bar, a polite live region, a tint per year / platform / game, and a type fit that steps the root font down in rem. Nine languages (`T.wrap.story`).
**Why** — the owner built their preview and said "solo veo el resumen, no el propio wrap": the page existed, the experience did not.
**Decisions** — A screen is the page's block without its card (`WrapStoryContext` read by `WrapBlock`), not the canvas's second layout per type: the plan says a
story screen is a block shown alone and big, never a second implementation. Order is the page's (the plan's table). `WrapPlatform` was split into
`wrap-ra-top` and `wrap-played` so each list can be a screen. The screens' data guards are in `storyScreens`, one list; a test walks every screen of the
owner's fixture and a Steam-only year so a block cannot go blank unnoticed. Taps are two real buttons under the stage (`tabIndex -1`; the bar has the
labelled ones) and the stage lets pointers through except on controls and scroll boxes. Fit steps are 1, .9, .8, .7 on `html` (`--wrap-fit`), never `zoom`.
**Open** — Not seen in a browser (none available to the agent): check on screen at 390, 1440, 2560, 1280×800, ~800×450 and 760×360, in Firefox too (the curtain,
the drift, the tint's `color-mix` transition). On a very short handheld a dense block may still overflow at 0.7 and scroll inside the stage. Slice 4 puts "Share your
year" in `WrapEnd`'s children slot. The canvas's per-type bespoke layouts (a huge figure beside covers, the runners-up strip) were not drawn.
**Watch out** — `useStoryFit` writes `--wrap-fit` on `<html>` and removes it on unmount; the story's `<style>` also sets `html { font-size }`. The curtain is on
`body` (a portal), so the year's ink is passed to it, not inherited. `next build` printed a Next `SecurityFatalError` advisory on its first run and passed on
the retry, as the brief said; nothing was acted on.

---

## 2026-11-22 — Annual wrap: snapshot version 2 and a preview (`feat/172-annual-wrap`)

**Did** — (A) `WRAP_VERSION` 2: the snapshot keeps `named` (title and badge of the first and last five unlocks), RA's `truePoints` and
`retroRatio`, Steam's `avgRarity` and `perfect`; the page shows the achievement itself in "The first and the last", a "Points and
RetroRatio" block in the RA chapter and an "In numbers" block in the Steam chapter (`wrap-ra-ratio`, `wrap-steam-figures`). Steam's
rarity read became `steamRarity` (rarest and average from one read) and `steamNamedEnds` names the ends from the schema.
(B) Preview mode: `WRAP_PREVIEW` (`lib/wrapMode.ts`), `POST /api/wrap/[year]/build` (pass 0, cut at now, `reserveAttempt('wrap-build')` 3 an
hour), `preview: true` on the GET's 404, `useWrapBuild`, `wrapError`, the not-ready state with its button (`wrap-not-ready`) and a notice on a
preview wrap (`wrap-preview-notice`); texts in nine languages. Docs: `wrap-plan.md` (Slice 2b), `architecture.md`, README and `.env.example`.
**Why** — the first page could not draw some of the approved design, and the owner wants to see their wrap before 24 December.
**Decisions** — `pass` is now 0 | 1 | 2 in the snapshot (0 = preview). A pass-0 row is never "current" for `nextWrapPlayer`, a real save over it resets
`story_seen_at`, and a preview replaces only a preview. RetroRatio counts hardcore unlocks only (softcore earns no true points). A 4xx's body rides on
`fetchWithRetry`'s error (`body`, `useRetryingRead.errorBody`) so the page can read the 404's `preview` flag, instead of a second request.
**Open** — to use it: set `WRAP_PREVIEW=true` in the environment (pre, or a local `.env.local` by hand), open `/wrap/2026`, press "Prepare my wrap
now". Needs migration 051 applied in that database. Slices 3-5 are still not built.
**Watch out** — a version 1 snapshot is "not ready" until rebuilt; the preview button also rebuilds it. Keep `WRAP_PREVIEW` off in production.

---

## 2026-11-21 — Annual wrap, slice 2: the page (`feat/172-annual-wrap`)

**Did** — `/wrap/[year]` (#172, `docs/wrap-plan.md` slice 2), no story and no share yet. `GET /api/wrap/[year]` (`requireSession`, the
signed-in player's own row only, `404 wrap-not-ready` for none or an older version, `400 invalid-year`, never cached; `readWrapSnapshot` in
`wrapStore.ts`), `useWrap` (through `useRetryingRead`; 404 is "not ready", not retried), the page and its skeleton under
`src/components/wrap-page/` (a hero, five acts, the end; every block its own folder), and the pure side: `utils/wrap.ts` (`WRAP_YEARS`, the pair
and inks per year as custom properties), `utils/wrapYear.ts` (the unlocks cut to 1 January to 24 December in the browser's zone, months, best day and
week, streak through `streaks.ts`, hours of the day, first and last, the calendar, the games' lists), `utils/wrapArchetype.ts`, `utils/wrapView.ts` (everything the page
draws, a block with no data is null and skipped), `utils/wrapText.ts`. `hourIn` in `utils/dates.ts`. Nine languages (`T.wrap`), the archetype names
as in the plan (es: Coleccionismo de platinos, Alma retro, Exploración, Madrugada, Constancia, Fidelidad, Todoterreno, A tu ritmo), each with a short line.
Test helper `src/test-utils/wrapFixtures.ts`: the owner's year (2,102 unlocks, 64 games, RA 1,613, PSN 379, Steam 110), deterministic.
**Why** — The page every visit after the first opens, and the base the story (slice 3) and the share image (slice 4) reuse.
**Decisions** — (1) **The wrap root takes the year's ink as its accent** (`.wrap-root` re-points `--accent`, `--accent-hover`, `--progress`), so kickers, the mark,
`DataBar`, the focus ring and buttons wear the year's colour with no change to the library; `text-wrap-ink` and `bg-wrap-gradient` are the explicit tokens.
(2) **The light inks of 2026 and 2028 are a step darker than the plan's** (`#1d706e`, `#865e15`): the plan measured on white, and on the light themes' ground they
were 4.12 and 4.46, so `themes.test.ts` (new case: every year's ink on every theme's page and card, and the hover) failed. The values moved, the rule did not.
(3) `utils/wrap.ts` is on the guard's `OWN_COLOURS` (the year's hexes live there, like a tier's); nothing was added to `uiGuard.pending.json`.
(4) `Figure` got a `display` look (a page-sized number in the display italic) instead of a hand-made one. (5) **`EnterOnView` widened** (docs and nothing in the
guard, which never listed it): the landing and the wrap's acts, each entering as it is scrolled to; the first screen (the hero) uses the load entrances. (6) The acts follow the
plan's table (the canvas's page board put "first and last" and "rarest" in other acts). (7) No share or story button: nothing stands in for slices 3 and 4, a comment marks the place in the hero and the end.
(8) A comparison shows whatever percentage the snapshot has (the copy is positive-only: "more than N %"); a low one reads oddly, so a floor may be wanted.
**Open** — To look at on screen (390, 1280, 1440, 2560, the handhelds with touch): the covers (RA box art comes one `raArt` call per game, kept in localStorage, so the first visit of a
heavy player makes about 30), the big figures' sizes at 2560, the chapters' strips. **First and last** show their game (cover, name, day), not the achievement: the snapshot keeps an unlock as a game and a key,
with no title or badge; showing them needs the builder to keep those two (a `WRAP_VERSION` bump). Not in the snapshot, so not drawn: RA's RetroRatio and true points, Steam's average rarity
and perfect count, each platform's own streak (the canvas had them).
**Review round (2026-11-21, the coordinator's screens at 390, 1440 and 2560)** — (1) Cover walls (hero, chapters, end) are one row: `WrapCoverStrip` + `useFitAcross`
(one shared height, each width from its ratio, a fixed 10 px gap, no wrap, only the covers that fit whole are drawn, at least one), so none is cut or alone on a second line. (2) `WrapCover` no longer
wraps `GameCover` (its Steam fallback is a ~120 px logo in a box with no width): it walks its own sources (RA box art, icon; Steam portrait, header, the snapshot's art) and when all fail draws a
quiet square with a 16 px platform logo inside the same clipped box. (3) The "Fully finished" box lost its stray "In order of date" line (kept as part of the box's accessible name). (4) The "When you play"
bars span the card. (5) The page column is capped at 1760 px from 2560 (1500 below) and the `uhd:` size boosts are gone from the wrap and `Figure`'s display look; the bar charts, the figures row and the rarest list no longer have a max width, so a wide card has no empty half.
(6) Blocks are top-aligned (no centring), and the streak card holds each platform's own streak (`streakBySource`) and the days with an achievement, like the best-day card beside it. (7) A badge that fails to load is
the same-size square, never the browser's icon. (8) Covers are shown whole at their own ratio (#203, as `GameHeroCover`): `WrapCover` holds the expected shape (`coverRatio`) until its picture's `naturalWidth`/`naturalHeight` is known, then takes it (no `object-cover`), and `WrapCoverStrip` collects those ratios so `useFitAcross` recounts what fits. Not matched: the canvas wraps its cover strip (`flex-wrap`, centred) rather than fitting one row.
**Watch out** — The snapshot's unlocks reach every zone's year; `deriveYear` trims them to the player's own, so `games[].unlocks` (counted by the builder) can differ by the few unlocks of
the 25th in a far zone. `T.wrap` for Polish and Russian avoids a case after a number ("w {n} dniach"): the sentences are built to read without declension.

---

## 2026-11-21 — Annual wrap, slice 1: the snapshot and its job (`feat/172-annual-wrap`)

**Did** — The wrap's data side, no UI (#172, `docs/wrap-plan.md` slice 1). `src/types/wrap.ts` (`WrapSnapshot`, versioned),
`migrations/051_wrap.sql` (`wrap_snapshots`, **not applied anywhere yet**, row in `docs/releases.md`), pure transforms
`src/utils/wrap*.ts` (window and passes, unlocks, games, rarity, platform blocks, figures, points, comparisons, `wrapAssemble`),
the reads `src/lib/wrap*.ts` (`wrapBuild` per player; `wrapRa` / `wrapSteam` / `wrapPsn` / `wrapXbox`; `wrapInputs` for the
score, hours, hidden games and points; `wrapStore` SQL; `wrapJob` the resumable run), `GET /api/cron/wrap` (four runs in each
window in `vercel.json`) and `POST /api/admin/wrap` (`{ userId }` or `{ all: true }`, `year`, `pass`), `T.privacy` in the nine
languages, `docs/architecture.md`.
**Why** — A wrap built ahead, never on a read; the page (slice 2) only reads the stored snapshot.
**Decisions** — The unlock window starts at 31 December 10:00 UTC (where UTC+14 reaches 1 January), the page trims to its own
zone. Day-based figures stay for the browser; `figures` (achievements, completed, longest streak, Vault Points) are counted
in UTC from what the rankings count (no Xbox, PSN only while verified) and are what the comparisons step ranks, only for a
figure at least 20 players have. Games new this year, Steam titles and Steam completions come from `score_games` (as fresh as
the last score refresh; the wrap does not refresh it); a Steam game is finished by `latestFullSetCompletedAt` over
`steam_unlocks`, an RA one by the awards (`raLatestCompletionAward`), a PSN one by the stored `completed_at`. Rarity: RA asks
the 4 games with the hardest unlocks (`getGameInfoAndUserProgress`, shares cached a day), Steam the 30 busiest games'
global percentages (cached a day, public call) and names the top 3 from the schema, PSN the stored rarity. A platform that
fails is left out and named in `failed`; every linked platform failing throws and nothing is kept. A snapshot whose story was
seen is never overwritten. The job picks players with no current snapshot (same version, and for pass 2 one built by pass 2
or already seen); the admin "all" runs that same run. Xbox: unlocks only, admins only, no 100 % games (no rule yet).
**Open** — Apply `migrations/051` to pre, then prod before the code ships. Archetype distribution on real data (the plan's
slice 1 note) is not printed yet: needs the owner's snapshot on pre. `ponytail:` two runs of the cron may overlap and build
the same player twice (harmless, the upsert is idempotent). Hobby plan: runs are separate cron entries; on Pro one
`* * * * *` inside the window is better. Top 3 rarest only; if the screen wants more, change `count`.
**Watch out** — Hours only exist from 21 November 2026 (`hoursSince`); `games[].minutes` is null for RA. PSN needs
`psn_players.year_at` set (the year whole) or the platform is left out of the snapshot (logged `psn-snapshot-not-ready`).
The admin route answers counts only: a wrap is private to its player.

---

## 2026-11-21 — The annual wrap's build plan (`feat/172-annual-wrap`)

**Did** — `docs/wrap-plan.md`: the wrap (#172, design v5.1) as five slices for agents: snapshot and job, the page,
the story, the share image, the way in (home banner and top bar entry). Indexed in `docs/README.md`.
**Decisions** (the owner's, 2026-11-21, also on #172) — `/wrap/2026`, a home banner and a top bar entry framed in the
year's colour (new each year) from 25 December to 6 January in the browser's zone, reachable from the profile after;
RA "Con más logros" may repeat games; the archetype is in. Mine, in the plan: the snapshot keeps the year's unlocks so
day figures are derived in the browser's zone (the server keeps none), comparisons ahead in UTC with 20 players at
least, two build passes (24 Dec 10:00 UTC and 25 Dec 12:00 UTC).
**Open** — the top bar entry and banner need a canvas round before slice 5; the archetype's thresholds are checked on
real data in slice 1; hours exist only from the day #208 reaches production.
## 2026-11-22 — Next 16.4.6 and patched dependencies (`fix/224-next-advisories`)

**Did** — `next` and `eslint-config-next` 16.4.3 → 16.4.6, and `npm audit fix` (no breaking changes): `zod` 4.6.7 and
`source-map-js` 1.2.4. #224.
**Why** — moderate advisories on Next ≤ 16.4.4 (cache leaks across root params with `'use cache'`, an SVG bypass in the
image optimizer, an HttpOnly cookie exposure) and two high ones in build tooling; every `npm run build` also printed
Next's security notice and exited 1 on its first run. After the upgrade it builds on the first run.
**Decisions** — the moderate findings left are all in Jest's tooling (`glob`, `minimatch`), dev-only and fixed only by a
major Jest upgrade: not worth it here.
**Watch out** — CLAUDE.md's floor (16.4.3, Vercel's Sofia Sans font build failures before it) still holds; check the first
Vercel build after the merge.

---

## 2026-11-21 — Hours played per game and day (`feat/208-playtime-history`)

**Did** — `migrations/050_playtime_days.sql` (`playtime_days`: user, source steam|psn, game key, UTC day, minutes) and
`src/lib/playtimeDays.ts`: `recordPlaytime` writes today's row for each game whose total rose (a game's first row is
its baseline), `forgetPlaytime`, `loadPlaytimeRows`, a 20,000-row cap per person and platform. `src/utils/playtime.ts`
`minutesInRange(rows, from, to)` reads it. Hooks: Steam's `withLastPlayed` (every owned-list read, every game, no new call),
PSN's `enrich` phase in `psnSync.ts` (from `Enrichment.played`, per played title, so a collection counts once).
Unlinking clears the rows (`forgetUnlocks` for Steam, `unlinkPlatform` for PSN; account deletion cascades). `T.privacy`
(nine languages) says it in the Steam and PlayStation paragraphs. Docs: steam.md, psn.md, architecture.md, releases.md.
**Why** — #208: the annual wrap (#172) and trajectory (#170) need hours in a period; platforms give only lifetime totals
and they cannot be recovered backwards.
**Decisions** — The day is the UTC day of the read (no stored time zone; comparisons use `utcDay`), so a rise is dated
when the app saw it, not when it was played. No PSN return-shape change: `fetchPsnEnrichment` already returned `played`.
`minutesInRange` leaves games with 0 minutes out of the map. The cap drops the oldest days, which can drop an old
baseline (only past 20,000 rows). Everything is best effort: a failed write is logged, the read goes on.
**Open** — `migrations/050` applied to pre and production on 2026-11-21. The 2026 wrap
has hours only from the day this ships; the 2027 wrap is the first whole year. No route reads it yet: #172 and #170 add theirs.
**Watch out** — The Steam hook lives in `withLastPlayed`, not `observePlaytime`: the latter only sees the games Steam
leaves undated, and the API key owner's are all dated, so a hook there kept nothing for that account (caught in review).
`recordPlaytime` runs alongside the dating queries and is awaited; it never throws.

---

## 2026-11-21 — Release v1.8.0 to production (`chore/merge-main-into-develop-4`)

**Did** — Merged `main` (v1.7.0) into `develop` (no file changes, it only records the link) and bumped to 1.8.0 for the
`develop` → `main` PR (51 PRs since v1.7.0: the antislop plan, the canvas reworks, the new landing, PSN epic #174, the
screen reviews). Milestone added to `docs/releases.md`.
**Decisions** — 1.8.0, a minor: new sections and big reworks, no new platform. Migrations `045`–`049` were already in
production, so nothing is applied at release time. The privacy text of #217 (PR #218) is merged into this branch, so
the owner merges two PRs (this one, then the release).
**Open** — After the merge to `main`: check `www.cheevovault.com` (sign in, a PSN profile, the admin PlayStation tab);
then archive this file's entries older than v1.8.0 to `archive/worklog-2026-11-to-v1.8.md`, as the header says.
Carried over from PSN (owner's, not code): renew pre's PSN-1, add PSN-4/5 with staggered expiries, the per-account vs
per-IP 429 check, the Pro crons, drop `psn_credentials` one release after this.
**Watch out** — Merge this PR with **"Create a merge commit"**, never squash: a squash drops the link to `main`.
Production needs `PSN_SECRET_KEY` (the same value as Preview, never changed) and `PSN_STATUS_TOKEN`; Telegram is optional.

---

## 2026-11-21 — Privacy policy: the PlayStation accounts and the stored data (`fix/217-psn-privacy`)

**Did** — `T.privacy` (all nine files in `src/translations/`): the PlayStation paragraph no longer says trophies are read "with the site's own PlayStation account" into "a cache that expires on its own". It now says they are read with several PlayStation accounts that belong to the site (never the user's own login), that what Sony says about a linked account (profile summary, trophy list, earned trophies, and play time and art when the history is public) is stored in the database so pages never call Sony and is refreshed in the background, that it is deleted when no CheevoVault account has that PlayStation account linked (daily sweep), and that what is the same for everyone (a game's trophy definitions, rarity) is stored once per game. `privacy.updated` is now 21 November 2026 in every language. #217, epic #174.
**Why** — the text described the pre-pool, cache-only PSN (#178, #179); the policy has to match what is kept.
**Decisions** — `T.terms` says nothing about how PSN data is read or kept, so it is untouched. The Xbox paragraph still says "cache that expires on its own"; it is still true for Xbox. No jargon in the text (no NPSSO, pool, token, snapshot, cache).
**Watch out** — `src/translations/load.test.ts` ("English is at hand...") fails on a clean `develop` too when jest also scans a stale agent copy under `.claude/worktrees/`; run `npx jest --testPathIgnorePatterns=.claude` here (982 suites, all pass).

---

## 2026-11-21 — The feats' designs approved (`docs/feats-designs-approved`)

**Did** — the owner approved the final designs: collection v4 (#171), trayectoria v5 Cuaderno (#170), the annual wrap v5.1 (#172). Each feat issue got an "Approved design, ready to build" section (what to build, what it needs, what is left to decide when the build starts); `docs/designs.md` and `docs/roadmap.md` say so.

**Open** — nothing is built. The wrap is wanted before 25 December 2026 and its hours need #208 first (hours cannot be recovered backwards); the owner has not said go on #208 yet.

---

## 2026-11-21 — The feats' canvas rounds, part 2 (`docs/design-rounds-5`)

**Did** — recorded collection v4 ("Por mes" top to bottom, the mode remembered, an Ideas board), trayectoria v5 (Cuaderno at the reference's card scale, scroll-in entrance, "Volver arriba") and the wrap v5 ("Tu año" figures, "Terminados" vertical and scrolling, top games per platform) in `docs/designs.md`.

**Watch out** — the owner felt the designs decay across stacked rounds: each canvas now opens on one clean page with the current design and keeps the rest on "Historia"; keep it that way, and rebuild a round cleanly rather than patch on top.

---

## 2026-11-21 — The feats' canvas rounds of 21 November (`docs/design-rounds-4`)

**Did** — recorded in `docs/designs.md`: collection v3 (b: group all games by year or month, a hover on the growth chart, the hero photo fading into the text), trayectoria v4 (Cuaderno chosen: the 2026-10-23 diary reference beside it, real badges per day, days raw with an optional grouping switch), the annual wrap v4 (texts through antislop, games played and new, game of the year by hours as [por calcular] pending #208, badges for achievements and covers for games, a chapter per platform, DLC and Steam library sections removed).

**Open** — #208 (hours played per game and day) decides whether the wrap can show hours this year.

---

## 2026-11-20 — The feats' second and third canvas rounds (`docs/design-rounds-2-3`)

**Did** — recorded in `docs/designs.md`: collection v2 (three variants on C; the owner picked b "El ritmo"), trayectoria v2 (Cuaderno and Álbum) and v3 (one background rule, one thumbnail frame), the annual wrap v2 (per-platform wraps, history) and v3 (one CheevoVault wrap with a "Cada plataforma" act, covers at their natural ratio).

**Watch out** — a design PR must close a docs issue of its own: the feat issue stays open, and a branch named with the feat's number makes CI write "Closes" on it (#171 had to be reopened).

---

## 2026-11-20 — Game page covers at their natural ratio (`fix/203-natural-covers`, #203)

**Did** — `GameHeroCover` draws every platform's cover at its own ratio, as RA's since #167: the same width on the
four pages (`COVER_SLOT`), height from the picture, no crop, no blurred bands, no 2:3 frame (`FRAME`, `FITS`, the
blurred copy and the `natural` prop are gone). A picture narrower than the slot keeps its pixel width (`maxWidth`), so
an icon is never blown up. The shapes held until the size is known moved with `raBoxRatio` into `utils/coverRatio.ts`
(`PORTRAIT` 2:3, `IGDB_COVER` 3:4); each header passes its `ratio` (PSN: 2:3 with a Store cover, else 3:4; Xbox 3:4)
and `GameInfoSkeleton` takes `ratio` instead of `cover="frame" | "natural"`. Steam's cover asks for
`library_600x900_2x.jpg` first (`steamAssetUrl(id, 'cover2x')`).
Measured on the owner's games (2560 / 1280 / 390, cover box page skeleton → hero → loaded):
Sly Cooper PS5 (IGDB 528×704) 324 → 288 → 288; GTA VI (Store 1440×2160) 324 throughout; GTA San Andreas PS4 (IGDB
528×704) 324 → 288; Portal 2 (`_2x` 600×900, was 300×450) 324; Assassin's Creed Liberation (no library cover, header
460×215) 324 → 101; Minecraft 360 (IGDB 528×704) 288 throughout; Pokémon Mystery Dungeon DS (RA 320×286) 304 → 195 → 193;
Pokémon Sapphire GBA (320×320) 304 → 216.

**Why** — the owner's decision on #203: no letterboxing on any page.

**Decisions**
- IGDB stays at `t_cover_big_2x` (528 px, 2.4× the 216 px drawn); `t_1080p` is 810×1080, triple the bytes, nothing
  seen. Sony's Store URL is already the original. No cached shape changed (the Steam URL is built in the browser, the
  IGDB and Store URLs are unchanged), so no `_vN` bump.
- Lists and cards keep Steam's 300×450 `cover`; only the page's cover takes the `_2x`.
- The ratio constants live in a plain util, not in the client component: a server `loading.tsx` importing a constant
  from a `'use client'` file gets a client reference, not the number.

**Open**
- A Steam game with no library cover now shows its wide header as a short band (Liberation: 216×101). That is the rule
  as decided; if the owner wants a portrait there, IGDB's cover on the page (as PSN does) would be the way.
- The page skeleton does not know the console (RA) or whether the Store has a cover (PSN), so it holds the platform's
  usual shape and the hero's own placeholder adjusts once (PSN 324 → 288, RA 304 → the console's box), as before.

---

## 2026-11-20 — The home's recent achievements fill their card (`fix/202-recent-fill`, #202)

**Did** — the profile column's "Logros / Trofeos recientes" (`MainPageProfileRecentList`, every platform) shows as many rows
as fit its card, three at least, through `useFitCount`; the list's box is `flex-1 h-0` with a floor of three rows
(`min-h-[9.75rem]`, `fit:min-h-[9rem]`), so its rows never count toward the column's own height (as "Most active" in #168).
Its loading shapes are the same count in the same box, and the profile's skeleton (`MainPageProfileSkeleton`) fills its
recents block the same way. `useFitCount` takes a callback ref now, so a box swapped for another (the shapes for the list)
is measured and followed. Steam's recent list (`loadRecentAchievements`) keeps 12 (was 5) and leaves hidden games out
before it counts. Measured signed in (Overview, classic): 2560×1440 RA 6 / Steam 6 / PSN 6 (under a row left: 19 to 45 px); 2560×1280
RA 4 / Steam 4 / PSN 3 (27 px left, under a row); 1920×1080, 1280×800, 390: 3. The Overview still ends at the screen at
1440 and 1280; 1920×1080 scrolls the same 142 px as before. Skeleton rows = loaded rows at 1440, 1280 and 1080.

**Why** — the owner (2026-11-20): since #164 and #195 the column is taller on a fit screen and a blank band sat under the
third row at 2560×~1280.

**Decisions** — RA's feed (two weeks, up to 500) and PSN's (every trophy of the last games) already return more than a
screen holds; only Steam was asked for more. Its extra unlocks cost nothing new: the ten games scanned are the same, and
only games that make the list need a schema (cached per language). Hidden games were dropped by the route after the cap,
so a hidden game's unlocks could take the places of shown ones; they are now skipped before the scan (the route still
filters, so hiding a game shows at once; unhiding waits for the 5-minute cache). The cover layout's side card
(`MainPagePortadaSideRecent`, 4 rows) is unchanged: it does not pass `listRef`.

**Open** — the Steam list's cache (5 minutes) still holds five per account after the deploy until it expires.

**Watch out** — the three-row floor is written in rem in `MainPageProfileRecent` (52 px rows, 48 on a fit screen): a row
that changes height must change it too. The skeleton's remembered height is per width only, so a test that changes the
screen's height at the same width sees a skeleton the old height for one load.

---

## 2026-11-20 — Annual wrap, first canvas round (`docs/wrap-design`, #172)

**Did** — the first round of clickable concepts for the annual wrap on a design canvas
(https://claude.ai/artifact/P4EH6b81mF7NUKNytkUc4o): A El telón (the story in four acts with the welcome's curtain
between them), B Las cartas (each moment a card that grows; pick four for the image), C El mapa del año (the heatmap as
the stage of the story; the page month by month). Each has the story (first time), the long page (coming back) and the
share image, at desktop and 390, beside today's closest screens (real captures of the home's Resumen, `/racha` and the
Collection), with grande / tranquilo / nuevo, accent and reduced-motion tweaks. Entry added to `docs/designs.md`.
Nothing in `src/` changed.

**Why** — #172: the owner wants the design on the canvas first ("los diseños quiero solo el canvas", 2026-11-19), from
their answers on the issue (2026-11-14): story first, page after; 1 January to 24 December; a share image with only what
the player picks; comparisons yes.

**Decisions** — real data only: the owner's 2026 from the app's own GET routes (RA heatmap year, Steam `unlockYear`,
PSN `recentTrophies?scope=year`, RA awards), local days (Europe/Madrid), cut at 20 November; the rest of the year is drawn
empty. The quiet year is the owner's Steam 2026 alone and the new account is a player who started on 10 November (both
labelled as illustrations). Comparisons and the year's Vault Points are [placeholders]: they need the computed-ahead
snapshot. No Xbox. The share images never carry "achievements to get" or follows.

**Open** — the owner picks a concept or a mix and answers on the canvas (where it lives and after 6 January, time zone,
archetype, what the image may show, which comparisons, a new account's year, hours). Then `docs/wrap-plan.md`.

**Watch out** — a new account still gets its whole year from RA, Steam and PlayStation (they give history before
sign-up), so a "short wrap" only happens for someone new to achievements; decide which year a new account's wrap counts.
The concepts were not render-checked by the agent (the canvas type forbids it); the owner may find layout slips.

---

## 2026-11-20 — Trayectoria, first canvas round (`docs/trayectoria-design`, #170)

**Did** — the first round of clickable concepts for Trayectoria on a design canvas
(https://claude.ai/artifact/HEE7BBB6FJ1uEnxiQzWypq): A El diario (the 2026-10-23 "Tu diario" board done well: a step per
day, a tinted card per game that grows into its day, the month calendar, milestones, the rarest, the streak, optional
private notes), B La tira (days side by side with their games and an upright bar; a calendar in Mes; the chosen day's
detail grows below), C Por juego (a row per game with a bar per day on a shared axis; three moments below). Each beside
today's closest screens (real captures of the home's Resumen and Actividad and of `/racha`) at desktop and 390 px, with
tranquilo / intenso / vacío and accent tweaks. Entry added to `docs/designs.md`. Nothing in `src/` changed.

**Why** — #170: the owner wants the design on the canvas first ("los diseños quiero solo el canvas", 2026-11-19), from
their answers on the issue (2026-11-14): the last ~10 days by default, week and month filters, no year, notes as an option.

**Decisions** — real data only: the owner's unlocks from 2026-09-01 to 2026-11-20 read from the app's own GET routes
(RA year, Steam `unlockYear`, PSN `recentTrophies?scope=year`), grouped by local day (Europe/Madrid). No Xbox (admin-only;
the Hoy captures show it because the owner is an admin). The "rarest" mixes % for Steam/PSN and RA true points, as the
home's "Desbloqueos raros recientes" does. Playtime is shown only where a platform gives it (Steam's last played and
two-week minutes); no sessions are invented. Vault Points per week are not drawn (an open question).

**Open** — the owner picks a concept or a mix and answers on the canvas: where it lives, unlocks only or also playtime,
notes (a table, limits and a `/privacy` change), how far back, Vault Points. Then a plan doc (`docs/trayectoria-plan.md`).

**Watch out** — the home's "Esta semana" figure counts the last 7 days, not Monday to Sunday; the concepts' "Semana" is
Monday to Sunday. Decide which one the page means before building.

---

## 2026-11-20 — Collection page, first canvas round (`docs/171-collection-design`, #171)

**Did** — the first round of clickable concepts for the collection page on a design canvas
(https://claude.ai/artifact/4S4wdVf6yhgWH8WpX4q8iF): A Estantería (shelves in the owner's order, cards that grow
into their detail, reorder in place), B Línea del tiempo (year / month / week with a chart on top), C Las cifras
(records and charts, the collection compact at the end). Each beside today's section (real captures) at desktop and
390 px, with an empty / few / many tweak. Entry added to `docs/designs.md`. Nothing in `src/` changed.

**Why** — #171: the owner wants a page of its own for the collection, designed on the canvas first ("los diseños
quiero solo el canvas", 2026-11-19); the home's section stays and gets a "Ver todo".

**Decisions** — all three keep the home section's filters and wording (`T.cards`), no Xbox, upright bars, the one date
format. Only real data is shown; what cannot be known yet (time each game took) is a `[por calcular]` placeholder.

**Open** — the owner picks a concept or a mix and answers: one order or several, which charts, public or private, and
the link with groups. Then a plan doc (`docs/collection-page-plan.md`) before any build.

**Watch out** — today's collection grid (`CollectionTile`) dates Steam games by last played, while
`docs/library.md` says a Steam completion date is the last unlock: the mock copies today's dates; a time view needs the
last unlock.

---

## 2026-11-20 — The home overview's activity a step smaller (`fix/195-smaller-activity`, #195)

**Did** — `.home-fit-chart` is `clamp(160px, 15dvh, 260px)` less the trim (was `22dvh, 320px` since #164 point 1) and the heatmap cell caps at 34 px on tall screens (`FIT_MAX_CELL`, was 40). At 2560×1280 the daily chart is 192 px (218 after #164, 164 before) and the heatmap shows 356 days (320); at 2560×1440, 216 px (317). The room goes back to the recently played rows; the Overview still ends at the screen's bottom.

**Why** — the owner (2026-11-20): #164 made the activity too big; a step between the old and the new size.

**Watch out** — the chart's height on a fit screen is what the screen leaves, capped by this clamp: lowering the cap is what shrinks it; the trim alone only removes overflow.

---

## 2026-11-20 — Library review (`fix/169-library-review`, #169)

**Did**
- A1: the shelves layout is gone: `LibraryShelves`, `LibraryShelf`, `LibraryShelfCard`, `utils/bentoLayout`, `LibraryEntryProgress`,
  `ui/Shelf` (only the shelves used it; its specimen and catalogue entry removed, CLAUDE.md and `docs/design-system.md` updated),
  the `.enter-shelves` cascade, the shelves skeleton, the search-to-list workaround and the list's back/Escape step to the
  shelves; their strings in the nine languages (`shelvesLabel`, `seeAll`, `seeShelf`, `openInList`, `shelves`). `LibraryLayout`
  is `list | cards`, the list the default; a saved or synced `shelves` is not an option of `useLibraryPrefs` and reads as the
  list. `LibraryShelfBanner` (the detail's backdrop) is `LibraryEntryBanner`; `utils/libraryShelves` is `utils/libraryEntries`.
  `/allGames?platform=psn` checked: it opens the list on PlayStation.
- A2: `LibraryToolbar` shares the list's columns (`LIBRARY_COLUMNS`): a compact search (`SearchInput` `sm`) as wide as the list,
  then the filters, the order and the views, all 44 px (the segmented `md` size, used only by the layout toggle, is 38 + 6).
  Below lg the search has its own row; on a phone the toggle shows its icons only, so the order and it share a line. At 1280
  the second column wraps, each piece holding the toolbar's height so its first line sits beside the search. "/" already
  focused the search.
- A3: an RA game with no progress record is at 0 % (`raUnstartedPct` in `libraryInsights`, used by the list and the folded
  previews); null only for a game with no achievements, whose row keeps the bar's room.
- A4: already fixed by #164 (`ToggleButton` and `content-start`); measured on LEGO Star Wars III (Xbox, 48 badges, 2560): two
  rows, 100 px. A contract test pins `content-start gap-1` on every platform's grid.
- A5: `overscroll-contain` removed from both list panes and from `LandingLibrary`'s panel. Chromium, /wantToPlay at 1920:
  before, a wheel up over a pane at its top left scrollY at 113; after, 0. Firefox (Playwright's, signed out, on the landing's
  sample library, the same pattern): 1074 to 0, and a wheel down still scrolls the pane first.
- B1: "About the game" for Steam (the store), PSN and Xbox (IGDB) on a game not started: console, developer, publisher, genre,
  release date, through `utils/gameInfoRows` (RA too). Each detail asks only on that list. While the facts load the panel holds
  its room (`infoLoading`); with fewer than two rows the hardest list takes the whole row.
- B2: the detail's figures are bare `Figure`s in `FIGURES_BY_THREE`, sharing the row; Xbox gets its gamerscore as RA its points.
  `Figure` has `steam`, `psn`, `xbox` tones (a play time). `InsightAchievement` types the `grade` and `gamerscore` it carried.
  Both skeletons draw the 65 px row.
- B3: the short lists show RA's points, Xbox's gamerscore ("10 G") or PSN's grade in the same place.
- B4: the row's date line and the page's error line use `Facts`.
- B5: a row's tag names the console (`entryConsole`: RA's, PSN's, the first of an Xbox game's; "Steam" for Steam) with the
  platform's logo, which a screen reader hears as the platform.

**Why** — the owner's review of the library (2026-11-14) and what the reviewer found (#169).

**Decisions**
- The open game's header badge still names the platform; only the rows changed (B5 asked for the rows).
- B1 asks for the facts on "Not started" only: it is the only list whose detail has "About the game".
- A2 keeps the quick filters in the toolbar, between the search and the order.

**Open**
- A5 not tried with a trackpad, nor signed in in Firefox (the Playwright Firefox has no session); the same CSS rule decides both.
- `PeriodAchievementsDay` / `PeriodAchievementsDays` keep `overscroll-contain` in a page that scrolls: they may trap the wheel
  the same way (not checked). The showcase picker's are in a dialog, which is right.
- Sly Cooper shows twice in the owner's PSN "Not started" list (two titles); not looked into.

**Watch out**
- A third layout needs its option in `useLibraryPrefs`, `LibraryLayoutToggle`, the `if-library-*` rules and `LOOK_SCRIPT`.
- The platform detail tests mock the details hooks (`use*GameDetails`); a detail that reads another needs its mock.

---

## 2026-11-20 — Groups and rankings review (`fix/168-groups-rankings-review`, #168)

**Did**
- A1: group art no longer draws the stored `image_icon` alone (for Steam the desktop client icon, often a 32 px .ico blown up to
  180 px). `coverSources(item)` (`group-cover-mosaic/GroupCoverMosaic.tsx`) gives the sources to try: Steam's 600×900 cover,
  its header, then that icon, from `source` + `game_id` (no migration); other platforms their stored art. `GroupCoverImage`
  (new, `groups/group-cover-image/`, the old strip slice generalised) steps through them on error, cuts a portrait from its
  top and draws a too-small picture at twice its size at most over a blurred copy. Used by the album card's band, a group's
  tiles and banner, the mosaic, the home's featured group and its tiles. The Steam list row (`SteamSortableItem`) asks for
  the cover; `SteamGameImage` never blows up its small icon fallback in a box over 64 px (`object-scale-down`).
- A2: the "Vitrinas" view is gone: `GroupShelfRow`, the list's view switch, `GROUP_VIEWS` / `GroupView`, the `groups-view`
  stored choice and its synced key, `T.groups.viewShelves` (nine languages). `GroupAlbumCard` and `GroupViewToggle` stay (the
  covers view and the group page's covers/list switch use them); `GroupCoverStrip` stays for the landing.
- A3: the whole ranking row opens the person: `RankingsPageUser`'s name link is stretched over its row (`after:absolute
  after:inset-0 after:z-[1]`, focus ring on the `::after`, `rowRadius` for its rounding); rows are `relative` (table `tr`,
  phone `li`, podium card, "most active" row) with a hover. `linked={false}` stays plain.
- A4: `HOT` 10 in `/api/rankings` (`HOT_MAX` in `useRankings` for the client). `RankingsPageHot` always draws (with data),
  numbered quiet rows where nobody is yet, "Nobody has earned points this week yet." (`T.rankings.hotEmpty`, nine languages)
  with nobody. From lg the aside is `h-[calc(100dvh-7rem)] min-h-min` and the card `flex-1 h-0 min-h-[9.625rem]`, rows by
  `useFitCount`: stuck, it ends 16 px above the screen's foot at 2560×1340 (9 rows) and 1920×1080 (3 rows); at 1280×800 the
  column was already taller than the screen and keeps one row (as tall as before). A phone shows all ten.
- B1: the list said 77/112 and the page 78/112 for "Noviembre": the list sums the stored counts and only RA games were ever
  written back (from the recently played feed). `useGroupCountsSync` (new, called by the group page) PATCHes every game whose
  live numbers (`useGroupProgress`) differ, once per value per visit, RA with its live points; `useGroupPage` lost its RA-only
  sync and its `recentlyPlayed` argument. Seen: the page sent Steam 2419090 22/37.
- B2: the new-group tile was 16.75rem tall and set the row; it is 13.25rem (the cards' 212 px), and the card's band is
  `flex-1` so a taller row grows the art, never a blank. Skeleton 212 px from sm.
- B3: a tile's "75% · Faltan 19" is `Facts`. B6: each fact of `GroupFacts` is `whitespace-nowrap`.
- B4: below lg the rankings platform chips are one row that scrolls (`useScrollFade`), the divider only from lg; Period and
  Order share a row when both fit (`max-lg:flex-auto`), else each takes the width (at 390 in Spanish they would truncate).
- B5: nothing to change: the group page's state strip already scrolls with its fade and no bar (#134), and `Tabs`' row lost its
  bar in #167 B3; checked at 390.

**Why** — the owner's review of groups and rankings (#168), and what the reviewer found there.

**Decisions**
- B1 writes back from the page rather than reading every library on `/groups`: the list stays one DB read.
- A4 fills the column to the screen instead of a fixed ten rows: ten rows overflow 1920×1080 by ~270 px.
- B4 keeps the selects whole on a phone rather than sharing a row with "Ordenar por Pu…".

**Open**
- The list catches up only once the group page has been opened (or a game added); the home's featured group does not write back.
- Firefox: the stretched row link relies on `position: relative` on a `tr`; checked in Chromium only.

**Watch out**
- `RankingsPage.test.tsx` mocks `useRankings`: a new constant exported there must be in the mock (`HOT_MAX`).
- `min-h-min` on the aside counts each child's min-content: the hot card needs `h-0` or its ten rows set the floor.

---

## 2026-11-20 — Game page review (`fix/167-game-page-review`, #167)

### Part B (B1–B8)

**Did**
- B1: Xbox's tiles said 73, the tabs 72 (Minecraft 360). Cause: `xbox:achievements:v5` was keyed by `lastPlayed`
  alone, and Xbox keeps the session's start while the game runs, so a list read mid-session kept its key after a later
  unlock. The key now carries `numAwarded` too, and the page reads the hero's count, gamerscore and share from a whole
  list (`xboxProgressFromList`, `utils/xboxTitles.ts`). Checked on the real page: 73 / 93 and 73 / 20. PSN (40 games,
  title list vs stored trophies) and Steam (counts from the list already) and RA (one answer) agree. IGDB's hero art on
  the Xbox page goes through `https()`.
- B2: the title's size is `clamp(2rem, 400cqi / chars, today's size)` over a container query on the middle column
  (`GameHero` `TITLE_SIZE`, `--title-chars`): about two lines' worth. At 1280 "Pokémon Mystery Dungeon: Blue Rescue
  Team" is 43 px on two lines (was four); short titles and every title at 2560 stay at 76 px.
- B3: `TAB_ROW` (every horizontal `Tabs`) lacked `[scrollbar-width:none]`, which the rail and the card-title rows had:
  that was the grey bar. Below sm the table's search takes its own row (`max-sm:order-first max-sm:basis-full`).
- B4: `TableTexts.search` (PSN: `T.psn.searchTrophies`, "Buscar un trofeo"); `T.psn.hideHiddenTrophies` is now "Ocultar
  spoilers" / "Hide spoilers", nine languages; both in `docs/i18n.md` → Vocabulary.
- B5: `formatStoreDate` / `parseStoreDay` (`utils/dates.ts`): Steam's text date read against every month name of the
  nine languages (Intl, short and long, alone and in a date), or year-first ("2014年1月15日"); no day → as it comes in
  sentence case. Rule added to CLAUDE.md and `docs/design-system.md` → One date format.
- B6: the facts end, on all four pages, with "Jugado por última vez" (where the platform gives it for the reader) then
  "Último logro" / PSN's "Último trofeo" (`T.gameInfoPage.lastAchievement`, `latestUnlock` in `utils/dates.ts`, from
  each page's list). Steam shows last played only with Steam's own date (`lastPlayedBySteam`, owned cache
  `steamOwned4:`, demo seed updated); RA has none in its game answer, so only the last achievement.
- B7: `GameInfoSubsetSelector` is a `nav` labelled by a Kicker ("Conjuntos de logros", `T.gameInfoPage.achievementSets`):
  each set a link with its badge (`alt=""`, the name is beside it) and its name, the open one `aria-current="page"` with
  the mark. Skeleton matches.
- B8: after B2 the right column still ended at ~250 px beside 340–620. From lg it stretches to the row
  (`lg:self-stretch`); `GameHeroMedia` takes up to three pictures: two are stacked and share the height, three put the
  first over the other two; a growing picture is `object-contain` over its blurred copy (as the cover). A phone keeps
  two side by side (the third is hidden there). Rows have a 8.75rem floor, so beside a short hero (Steam at 2560) the
  right column is ~20 px taller than the middle, no more.
  The skeleton draws the same (`GameInfoSkeleton` reads `MEDIA_GRID` / `MEDIA_ROWS` / `MEDIA_BOX` from `GameHeroMedia`): its right
  column went from 231 px (pictures 144) to 375 (288), the loaded one being 379 to 616 by game.

**Decisions**
- "Hide spoilers" rather than a `Switch`: the button is the table's one extra control and the owner said not to touch
  the dialogs; the label now says what it does.
- Steam's estimated last-played (#113 steps 2–3) is not shown as a fact: it is "never later than the truth", not a date.
- No `_vN` bump for Xbox: the key gained a part, so old entries are simply not read again.

**Open**
- The owner should look at B8's stacked RA pictures (DS shots are tall, so they sit narrow over the blur) and B2's
  sizes at 1280 / 2560; at 1280 "Pokémon Sapphire Version" still takes three lines (74 px, as before).
- `GameInfoSkeleton`'s middle column (250 to 294 px) is shorter than the loaded one (340 to 616: title, summary, subsets),
  so the hero still grows on load at 1280 and on RA/PSN at 2560; the right column follows the row, not its own content.

**Watch out**
- `TITLE_SIZE` needs `@container` on its parent and `w-full` on it below lg (the column is `items-start`; with
  inline-size containment it would collapse to 0).
- Python heredocs in Git Bash mangled `\b` and `\u` in a regex; write such edits with the editor or a Node script file.

### Part A (A1–A4)

**Did**
- A3: Steam's "likely needs online play" guess is gone: `utils/steamOnline.ts` (+ test), its call and its
  `steamOnlineModes:<appid>` cache in `api/steam/achievements`, `getAppCategories` in `steamClient.ts`, `likelyOnline`
  (type, mapper, landing sample), `SteamOnlineBadge` (table tag, window, grid tooltip), the warning notice over Steam's
  table, the `T.steam.likelyOnline*`, `T.plurals.onlineCount` and `T.gameInfoTable.onlineText` strings, and the AI
  export's `mayNeedOnline` (its Steam prompt now asks the AI to flag online ones it knows of).
  **How it worked, if it ever comes back** (git has the code, last in `f0804a0b`): the route read the store's
  categories for the game (`appdetails?filters=categories`, English, cached 24 h as `steamOnlineModes:<appid>`):
  MMO 20, cross-platform 27, online PvP 36, online co-op 38 meant online; plain multiplayer 1 meant online unless a
  shared/split-screen category (24, 37, 39) was there. Then each achievement's English name + description was matched:
  "online / ranked / matchmaking / lobby" always counted, "multiplayer / leaderboard" unless the store said no online
  modes, "match / co-op / versus / pvp / friends / clan…" only in a game with online modes, and "local / split-screen /
  offline / couch" beat everything. Shown as "Online?" with a hint that it was an estimate.
- A2: the missables are a folded panel again (`missable-panel/MissablePanel`, on `Accordion` in a new `tone="danger"`):
  the head says how many can be lost, open it lists each unearned one (badge, title, description, `ListRow wrap`); a
  row opens the table's own window (`setSelectedId`, RA's `AchievementModal`). `MissableNotice`, the table's `notice`
  filter, `showOnlyThese` / `showAllAgain` / `missableMore` are gone. The hero's "N perdibles" chip is a link to
  `#missables` (`GameHeroChip href`, only on the viewer's own page: `GameInfoHeader linkMissables`), which opens the
  panel; folding it by hand drops the fragment so the chip opens it again. `Accordion` also takes `open` /
  `onOpenChange` / `id`.
- A4: `ui/FoldList` (+ specimen in `/design`, guard rule): `ShowMore` and the list as one piece. Folded, the last row
  fades out (`.fold-fade`, a mask); unfolding grows the box (a height transition run from JS measurements, CSS motion)
  and brings the new rows in with `enter-rise`, staggered (`foldItem(i, cap)` marks them, only while
  `[data-unfolding]`, so a later sort does not replay it); folding shrinks back, then drops the rows and focuses the
  button. Nothing moves with reduced motion. Used by the four game tables (`ShowRestButton` deleted) and `BadgeGrid`
  (`ShowAllButton` deleted). `ShowMore` takes a `ref`.
- A1: `game-hero/game-hero-cover/GameHeroCover`, the one cover, given to `GameHero` as data (`cover={{ sources, alt,
  natural, ratio, pending, optimized, fallback }}`). Steam, PSN and Xbox: a 2:3 frame; a portrait (within 0.06 of
  2:3) covers it, any other shape is `object-contain` over a blurred, darkened copy. RA: `natural`, the box at its own
  ratio, holding `raBoxRatio(console)` (`utils/raBoxRatio.ts`, measured on the owner's library) until loaded. Steam
  tries cover → header → icon (its logo when none); PSN: Store cover → IGDB's (`details.coverUrl`) → trophy icon;
  Xbox: IGDB's box art (`details.coverUrl`, through `xboxMappers.https()`, now exported) → the title's tile. The
  detail hooks expose `isLoading`, so the cover waits (`pending`) instead of swapping an icon for the box art.
  Server: `igdbPsnArt` (PS4/PS5 platforms, the same `artOn` cache as PS3/Vita) called by `/api/psn/details` only for a
  game whose snapshot has no cover; Xbox's `/api/xbox/details` already sent `coverUrl`. `GameInfoSkeleton` takes
  `cover="natural"` on RA's pages (a 0.71 box) and holds 2:3 elsewhere.

**Why** — the owner's review of the game pages (#167, part A).

**Decisions**
- No `_vN` bump for Steam: the dropped field was built per request; no cached shape changed (the schema, player and
  rarity caches are untouched). `steamOnlineModes:` rows just expire.
- The missables chip uses the URL fragment, not shared state: the header and the table are siblings on the page and
  the header is also drawn on other people's pages, where there is no panel.
- FoldList keeps the caller's slicing (the hidden rows are not in the page while folded, so not focusable) and
  animates with an inline height transition; `interpolate-size` would need no JS but Firefox lacks it.
- The cover frame covers only within 0.06 of 2:3: an Xbox 360 box (≈0.75) is shown whole with thin blurred bands
  rather than cropped.

**Open**
- Firefox: the fold's motion was not tried in Firefox here (the Playwright Firefox build does not match the installed
  playwright-core); the owner should try "Mostrar los N restantes" there.
- `XboxGameHeroBackground` took IGDB's `heroUrl` without `https()`: fixed in part B (B1).

**Watch out**
- The dev server (Turbopack on Windows) did not pick up `globals.css` written by a script: an edit through the editor
  did. If a new class seems missing, check the served CSS before the code.
- Steam's `library_600x900` is missing for some games (Assassin's Creed Liberation): the frame then shows the store
  header whole over its blur, which is intended.

---

## 2026-11-19 — Home review: the seven points, the local day and the badge window (`fix/164-home-review`, #164)

**Did**
- 2: the trophy cabinet is five columns again (`grid-cols-[repeat(5,minmax(8.5rem,1fr))]`, a fifth each even with fewer games),
  skeleton too; #156's no-medals, `Facts`, "how it was finished" and date kept.
- 3: `main-page-friends-cards/MainPageFriendsCards`: three cards, the next ones peeking under a mask (`inert`, `aria-hidden`),
  "See more" (`T.friends.seeMore`, nine languages) to `/following`; the count through `Facts`. On two columns (sm to xl) a fourth
  card is shown so the row has no hole. Skeleton folded the same way.
- 4: "Games in common" gone: `MainPageFriendsShared`, `sharedWithFriends` and its types, `T.friends.shared` / `sharedEmpty`.
- 5: "Your consoles" shows whatever the profile tab: `consoleTiles` (`utils/library.ts`) adds PlayStation by console ("PS4 · PS5"
  counts on both, unticked consoles out, done = 100 % of the whole set) and Steam as one tile (started games); Xbox out. One skeleton
  until RA, PSN and Steam libraries are in. PSN/Steam tiles link to `/allGames?platform=psn|steam` (new: `allGames/page.tsx` reads
  `platform` on the server, `LibraryPage` takes `initialPlatform`). Icons: `PLATFORM_CONSOLE_ICONS` in `src/constants` (empty; the
  platform logo stands in).
- 6: from lg, `.home-fit-scroll:has([aria-expanded="true"]) { contain: size }`: the list with an open card stops counting toward
  the top row (the grid sized the row by the card's content whatever the stats section, which is why the first fix, only
  exempting the open row from the Overview's "never shrink" rule, did nothing with Explore open). The profile column sets the
  height and the panel scrolls. Seen signed in: Overview and Explore at 2560×1440, 1280×800, the public profile; pinned fits.
  The wide gaps between badge rows were not the wrap: `ToggleButton` got a fixed `relative` in #162 (for its touch area), which
  beat the pin star's `absolute` on a badge's corner, so the star sat under the badge and each badge was 60 px tall. Only
  PSN, Steam and Xbox grids pass `pins` (RA pins from its detail modal), so only they showed it, and only on your own pages.
  `ToggleButton` now positions itself only when the caller does not. `BadgeGrid` also wraps with `content-start`.
- Badges open a window on every platform (the owner's pick, 2026-11-19): `BadgeGrid` takes `detail` and keeps the open one; RA
  opens `AchievementModal`, Steam/PSN/Xbox `BadgeGridDetail` (the table's `AchievementTableDetail`). The corner star and the
  badge links to the game page are gone (`href`, `pins` and `BadgePins` removed); the tags each platform adds live in
  `hooks/useDetailOptions.tsx`, read by the table and the grid.
- 7: `--figure-mark` (`"/"` slanted, `none` round) and `FIGURE_MARK` for the mark between bare figures; `Tabs` and `Facts` keep `--mark`.
  CLAUDE.md, `docs/design-system.md` and the `/design` catalogue say so.
- Your own days on your own calendar (the owner's report, 2026-11-19: an unlock at 00:50 in Madrid showed "19 nov" but the
  streak, the heatmap, today / this week / 30 days, the daily chart and the day dialog put it on the 18th, every platform). The
  day keys were the UTC date part of the platforms' strings (`a.Date.split(' ')[0]`, `utcDay`). New in `utils/dates.ts`:
  `dayIn(t, timeZone?)` (the browser's zone without one), `unlockDay(s, timeZone?)`, `isTimeZone`, `weekDays` / `mondayOf`
  (replace `utcWeekDays`). Routed through them: `streaks.ts` (`calcAllStreaks` / `activeStreak` / `streakSummary` take a zone),
  `periodDays.dayOf`, `utils.tsx` (`groupByDays`, `countByDay`, `groupByDaySource`, `activityKpis`, `getBestMonth`,
  `calcThisMonth`), `friends.friendStats`, `MainPageHeatmap`, `MainPageBestPeriod` (weeks Monday to Sunday locally),
  `MainPageTopGames`, `MainPagePeriodStats`, `DayAchievementsModal`, `StreakList`. The header: `useStreakSummary` sends
  `&tz=<browser IANA zone>`, `/api/me/streak` keeps it only when `isTimeZone` (else UTC) and `loadStreak(…, timeZone, now)` counts on it.

- 1 (the Overview's charts, done 2026-11-19): new `fit:` variant (`globals.css`, = the `.home-fit` query, `FIT_SCREEN` in
  `lib/homeFit.ts`). On those screens: the stats section `fit:pt-0 fit:gap-3` (the gap above "Stats & activity" from 72 to 52 px),
  the profile column tighter (`fit:gap-2` under the tabs, `fit:gap-2.5` between cards, `fit:p-4` on the profile card, recents and
  contributions, `fit:py-1` on a recent row), so the tallest profile (PSN/RA) went from 777 to 737 px and the floor with tabs
  from `48.25rem` to `46.125rem`. Daily chart `clamp(160px, 22dvh, 320px) - trim` (was `20dvh, 260px`), `MAX_TRIM` 160 (was
  100). Heatmap: `useHeatmapGrid` takes `maxCell`; `MainPageHeatmap` asks for `FIT_MAX_CELL` (40) on `fit` screens, 30 elsewhere.
  Skeleton: same classes, and its row of figures is `lg:min-h-[83px]` (it was 72 vs the loaded 83, an 11 px jump at load at
  every desktop size, measured). Numbers (classic, Playwright, every profile tab the same): 2560×1440 chart 260→317, heatmap
  card 366→422, cells 30→40 (306→236 days), rows 118→112, ends at 1440. 2560×1280 (the owner's real viewport, 1392 screenshot
  minus the browser bar) chart 164→218, cells 22→29 (365→320 days), top 777→738, ends at 1280. 1920×1080 cannot fit (top 738 +
  stats 420 > 1016): it scrolls 142 px (was 200), chart at its 160 floor as before. 1920×990, 1280×800, 800×450, 760×360, 390:
  identical numbers. Cover at fit sizes: gap tighter, chart 260 (no trim, as before), cells 30→36 (306→264 days at 2560).
  Skeleton = loaded at 1440, 1280, 1080 (±1 px).

**Why** — the owner's review of the home on pre (2026-11-13), issue #164; the days, the owner's report of 2026-11-19.

**Decisions** — PSN tiles open the library on PlayStation, not on one console: the library has no PSN console filter (the owner
chose the `?platform=` link, 2026-11-19). The owner has no PS3/PS4/PS5/Vita/Steam pixel icons and none of the free packs looked
at (itch.io: Caz's consoles, BenJelter, thatdoc) has them in this style; drawing them is open.
Days: one rule, "your own days are your local calendar; rankings use UTC days so everyone is measured on the same clock". Vault
Points (`score_periods`, `vaultMe`'s weeks and seven days, `vaultLevel`) and the rankings' streaks (`streaksOf`) stay UTC, no
`RULES_VERSION` bump; the landing's samples stay UTC (static page, its server and browser must agree). The 60-day `activitySince`
cut in `MainPageCharts` is a window, not a day key, and was left.

Point 1: a taller heatmap at a fixed width shows fewer days (the height sets the cell); 30 px cells left a blank band in a
taller card (the owner's rule: no blank inside a card), so the cap rises on `fit` screens only. The profile's 2×2 figures were
left as they are (four across would win ~80 px more at 2560, but it changes the card's shape: canvas first).

**Open** — Point 1, for the owner to judge on the real screen: the tighter profile column and gap, the heatmap's fewer, bigger
days at 1440, and whether 2560×1280 is tall enough. At 1440 the profile column still has ~60 px spare at the bottom (the chart
cap holds the heatmap filled). 1920×1080 stays a little taller than the screen: the profile alone is 738 px. The console icons.

**Watch out** — 3 and 5 not yet seen at 390 and in Firefox; 6 not yet in Firefox. Playwright (Chromium) can be signed in by the
owner on `localhost:3000/authPage`; block every non-GET `/api` call while looking, never change the account.
Days: a new feed or count of your own unlocks keys its days with `dayOf` / `unlockDay`, never `a.Date.slice(0, 10)` or `utcDay`.
Your streak on the rankings can differ by a day from the header's near midnight (UTC there). `process.env.TZ = …` inside a jest
test does not switch the zone (the sandbox's `process.env` is a copy, and `TZ=` on Windows is ignored): zone tests pass an
explicit zone, or build the platform string from a local `new Date(y, m, d, h, min)`.

---

## 2026-11-19 — PSN phase 5: the sync on screen, numbers, alerts, switches, load test and runbook (`feat/180-psn-sync-ux`, #180, epic #174)

**Did**
- `migrations/049_psn_metrics.sql` (applied to pre and production on 2026-11-19, ahead of the code: additive):
  `psn_account_stats.forbidden` and `.by_fn`, `psn_timings` (each Sony call and PSN page read), `psn_sync_jobs.started_at`.
- Server: `utils/psnSyncStage.ts` (stage, steps, progress, ETA, place in line, stale, trouble) in `GET /api/psn/status`
  (`psnQueue.psnQueueOf`, `psnAccounts.psnUsableRate`, `psnStore.psnDeltaCount` now counts started games);
  `psnMetrics.ts` (`timedPsnRead` on the eight read routes, `psnMetrics`), carried by `psnPoolStatus` to the admin panel,
  the alerts and `/api/ops/psn/status`; each Sony call records its function, 403s and time in the lease's statement
  (`withPsnAccount(work, fn)`); `psnMode.ts` (`PSN_MODE`, `PSN_POOL_ENABLED`); the `titles` job's play data is its own
  `enrich` job so a crowd of links each gets its library first.
- Client: `usePsnSync` (reads the state while it moves, toasts, the refresh button's POST), `useSecondsLeft`,
  `MainPageProfilePsnSync` (last read, countdown, a live line, steps, `ProgressBar` with `valueText`, ETA; a chip on
  phones) **only above the skeleton during the first sync**: a first version put it inside the PSN profile card and
  the owner rejected it (it broke the column's look; the card stays as every platform's, phase 4's "Updated…" line
  removed too). Where routine syncs and "under maintenance" show once the card is there: to design on the canvas, `utils/psnSyncCopy.ts`; `T.psn.sync`, `T.psn.errors.paused` and four toasts in the nine languages
  (`T.psn.nextSync` removed: the countdown replaced it). `ProgressBar` gained `valueText` and stays still under reduced motion.
- Admin: `AdminPsnPoolMetrics` under the accounts (p95s, reads served, queue, 429s; per account by function, 429 %,
  401, 403, p95, days left; the switches).
- Alerts: 429 above 1 % in 5 minutes (was 5 % an hour), queue lag p95 above 15 minutes, page read p95 above 1 s.
- `psnLoad.test.ts`: 10 / 100 / 1,000 links, chaos (one account 429, expired tokens, Sony 5xx, every account down, dead
  worker); never a 5xx. Runbook in `docs/platforms/psn.md`.

**Why** — issue #180: the last phase of the PSN-at-scale epic: a person sees what the queue is doing in plain words, the
owner sees the numbers and is alerted, and there is a written plan for a bad day.

**Decisions**
- The issue's "core p95 under 60 s for 1,000 links" is not reachable with Sony's budget (one call a link at 150 calls a
  minute on five accounts: 380 s); it holds to ~140 links a minute. Measured and written down, not promised.
- No sheet over the profile on phones: the details fold behind a chip in the card (the spec's "a chip, not a modal").
- Routine syncs are quiet: toasts only for a first sync seen from its start and a refresh the user asked for; only the
  latter refetches (the reads wait out a first sync by themselves).
- `PSN_MODE`/`PSN_POOL_ENABLED` are env vars (a redeploy), not a panel switch: no new mutable state for a rare lever.
- A 403 now counts as `forbidden` (an answer, healthy) instead of `ok`.
- Not designed on the canvas first: a status block inside the existing card, from library pieces; review it on localhost.

**Open**
- Check on localhost with a real account: link → status line and steps → toasts; the admin numbers.
- Design on the canvas where the sync state (routine sync, old data, under maintenance, the refresh countdown) lives
  once the card is shown, without touching the card.
- Pre's PSN-1 is quarantined since 2026-11-16 (Sony refused its sign-in; production's is fine): renew it from pre's
  admin panel.
- With two accounts: whether Sony's 429 is per account or per IP; PSN-4 / PSN-5 and the staggered expiries.
- On Pro: `psn-worker` every minute and `psn-alerts` every 5 minutes.

**Watch out**
- Without `049`, every Sony call fails to record (and the call's own answer is kept: `finish` logs and goes on), and the
  status, numbers and alerts fail.
- `psnLoad.test.ts` models time from calls; a change to what the core costs moves its table.

---

## 2026-11-16 — PSN phase 4: snapshots in Postgres, a sync queue and delta sync (`feat/179-psn-snapshots-queue`, #179, epic #174)

**Did**
- `migrations/048_psn_snapshots.sql`: `psn_players`, `psn_player_games`, `psn_player_trophies` (earned only), `psn_games`,
  `psn_trophies` (definitions and rarity for everyone, texts per language), indexes for the delta and the queue. **Not applied
  by the agent: pre before this ships, production with its release** (`docs/releases.md`).
- `psnStore.ts` (all the snapshot SQL), `psnQueue.ts` (`psn_sync_jobs`: enqueue that only raises urgency, `SKIP LOCKED` claim,
  backoff, sweep), `psnSync.ts` (phases `summary` → `titles` → `recent` → `history` → `score`, 20 games a job, the kick after
  traffic, link and cron helpers), `psnSnapshot.ts` (the readers: database only, 202 + a queued sync when nothing is stored).
  `psnClient.ts` keeps only Sony fetchers (`fetchPsnSummary`, `fetchPsnTitles`, `fetchPsnEnrichment`, `fetchPsnGame`);
  `psnCache.ts` is gone.
- Routes: `bootstrap`, `status`, `refresh` (202/409/429), `games` (paged, hidden games and unticked consoles out),
  `game/[npwr]`, `cron/psn-worker` (daily 04:30 in `vercel.json`); the old PSN routes read the snapshot. Link reads the summary
  now and queues the rest (priority 0); verify queues a profile read (0).
- Vault Points: scoreRefresh's PSN plan reads the store (key = the date its trophies belong to); the `psn-score` brake is gone
  (no Sony call to brake). Scoring numbers unchanged, no `RULES_VERSION` bump; `psnScoreParity.test.ts` proves it on a fixture.
- Client: `fetchUntilReady` waits out a 202 in `usePlatformRead` and the console library, so the summary, the library and a
  game page keep their skeletons until the first sync lands (as the year already did).
- Measured (`psnCallBaseline.test.ts`, rewritten with `test-utils/memoryPsn.ts`): a visit waits for **0** Sony calls (phase 2:
  9 / 10); link 3; first sync 1,027 / 2,050 (once; phase 2's background plus score fill was ~960 / ~1,920); a quiet refresh 1;
  one new trophy 10 / 13. Table in `docs/platforms/psn.md` → Snapshots and sync queue.
- Docs: `docs/platforms/psn.md`, `docs/performance.md`, `docs/architecture.md`, `docs/releases.md`, `CLAUDE.md` → Platforms.

**Why** — issue #179: with a page reading Sony, more accounts would only hide a live-call architecture; reads must come from
Postgres and syncing must be a fair background job before PSN-4 and PSN-5 join.

**Decisions**
- **No frequent cron** (Hobby fails a sub-daily one): the queue is drained after PSN traffic (`after()`, 20 s, one drain per
  instance) and by the daily cron (55 s). On Pro: `* * * * *` on `/api/cron/psn-worker`.
- **No `s-maxage`** although the issue asked for it on public pages: every PSN read depends on the viewer (a private profile is
  refused to others), so all stay `private` + `Vary: Cookie`. Images already go through `next/image`.
- Jobs stay per user (the 047 table), snapshots per PSN account; two users of one account each sync it (rare).
- The delta needs no cursor: a game is due while `trophies_at` differs from `last_trophy_at` (or a page asked for it).
- A game without DLC is one group built from the list: 2 fewer calls per game. Groups' names come per language.
- The language: the link stores the reader's (`serverLanguage()`); later readers set it for the next syncs. Texts already
  stored stay in the old language until their game moves or is opened (a `ponytail:` note says how to re-read the year).
- One game failing fails its job (others kept); a game Sony always refuses would hold its account's delta until the job fails
  for good (`ponytail:` note in `psnSync.readDelta`).

**Open**
- Apply `048` to pre, then check with a real account: link → 202 → data within a minute or two; a game page; the refresh
  button; `/api/psn/status`; the worker's `[psn] calls` log lines.
- Not done here: adding PSN-4 / PSN-5 from the panel 1–2 days apart and staggering the five expiries (the owner's, with real
  accounts); a load test of 100 links against a real database (the worker path is covered by tests, every read answers 202,
  never 5xx). Phase 5 (#180): the UX states, progress, the friendlier 429 words, metrics and the load test.

**Watch out**
- A route that reads PSN must go through `psnSnapshot.ts`; `psnClient`'s fetchers are the worker's.
- Without `048` every PSN page answers 502 and linking fails after the search.

---

## 2026-11-16 — The admin unlock focuses the authenticator code (`fix/185-admin-code-focus`)

**Did** — `AdminUnlockTotp`'s code field takes focus (`autoFocus`) when it appears after the password, with a test (#185).
**Why** — the owner had to click the field before typing the code.
## 2026-11-16 — PSN phase 3: the service-account pool, its admin panel and Telegram alerts (`feat/178-psn-account-pool`, #178, epic #174)

**Did**
- `migrations/047_psn_account_pool.sql`: `psn_service_accounts`, `psn_account_leases`, `psn_account_stats`, `psn_alert_state`,
  `psn_sync_jobs` (phase 4's, empty), and the copy of `psn_credentials` into PSN-1 when the pool is empty. **Not applied by the
  agent: pre first, before this merges; production before its release** (`docs/releases.md`). The app runs the same copy on first
  use of an empty pool (`psnAccounts.seedPsnPool`), then `PSN_NPSSO`.
- The pool: `psnAccounts.ts` (all its SQL, sealing with `PSN_SECRET_KEY` under `psn-account:v1`, the old derivation still read),
  `psnPool.ts` (`withPsnAccount`: weighted pick, a lease per call, 429/5xx on another account twice at most, refused token dropped,
  403 never retried), `psnTokens.ts` (per account under `SELECT … FOR UPDATE`, access at ~50 min, refresh token at ~7 days),
  `psnAccountCheck.ts` (test an NPSSO before keeping it, the canary), `psnMaintenance.ts` (upkeep after PSN traffic every 15 min and
  from the cron). `psnBudget.ts` is now per account (`rate_per_min` × 15). `psnCall(fn, (auth) => …)` takes the account's auth;
  `psnCredentials.ts` and `/api/admin/psn` are gone.
- Admin: routes `/api/admin/psn/accounts` (GET, POST), `[id]` (PATCH, DELETE), `[id]/test`, `[id]/rotate`, `/api/admin/psn/pool`;
  the PlayStation tab rebuilt (`admin-psn-accounts`, `-account-row`, `-pool-summary`, `-renew-modal`, `useAdminPsnAccounts`).
- Alerts: `telegram.ts` (send-only), `psnAlerts.ts`, texts in Spanish in `psnAlertMessages.ts`, `/api/cron/psn-alerts` (daily
  09:15 UTC in `vercel.json`), `/api/cron/psnToken` now the mail fallback per account when Telegram is not set. Status for the owner's
  agent: `/api/ops/psn/status` (`PSN_STATUS_TOKEN`, `psn-status` limit).
- Docs: `docs/platforms/psn.md` → Service-account pool, `docs/accounts.md`, `docs/architecture.md`, `docs/releases.md` (047, the
  variables), `CLAUDE.md` → Platforms, `README.md`, `.env.example`.

**Why** — issue #178: more than one PlayStation account behind PSN, with a panel comfortable for the owner and alerts before a
sign-in dies.

**Decisions** (the owner's, through the coordinator, 2026-11-15/16)
- Infrastructure only, one real account: no fake accounts seeded; PSN-1 alone behaves as before (the call baseline is unchanged,
  `psnCallBaseline.test.ts` now runs through the real pool with one fake account).
- Telegram goes through the owner's own bot (Hermes polls it): send-only, no webhook, no `TELEGRAM_WEBHOOK_SECRET` /
  `TELEGRAM_ADMIN_IDS`, no `/status` commands; instead the read-only `/api/ops/psn/status` for Hermes.
- Alerts for pre and production separately, to the same chat, tagged `[PRO]` / `[PRE]`. Vercel crons run only on production, so
  production also reads pre's pool through `PREVIEW_DATABASE_URL` set in Production (`src/lib/preDb.js`, read-only
  transactions); pre's dedup is in production's `psn_alert_state` under `pre:`. Pre and local never send.
- "Fewer than two usable" fires only when two or more accounts are meant to serve (active or quarantined): silent with one.
- One limiter: the per-account budget reuses phase 2's `psnBudget`, so no `psn_account_budget` table.
- A refused token drops the tokens and the account is quarantined only when a fresh sign-in is also refused (not on the first
  401): with one account a stale token would otherwise take PSN down until someone renews it.
- Canary = `getUserTrophyProfileSummary(auth, 'me')` (gives the account id) + `getProfileFromAccountId` (the online ID). The
  NPSSO step alerts are keyed by the expiry date, so a renewed sign-in is warned about again 46 days later.
- Vercel's plan was not checked: the cron is daily (a sub-daily cron fails the deploy on Hobby); the upkeep also runs after PSN
  traffic. On Pro it can be `*/15 * * * *`.

**Open**
- Apply `047` to pre, set `PSN_SECRET_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `PSN_STATUS_TOKEN` (and
  `PREVIEW_DATABASE_URL` in Production for the `[PRE]` alerts), then check PSN-1 in the panel: its online ID, Test, a Renew.
- **Pending until a second account exists:** whether Sony's 429 is per account or per IP (load one account while another is
  idle, numbers from `psnCallsPerMinute()`; record in `docs/platforms/psn.md` → Call baseline), and the "Done when" items that
  need PSN-1..3 (a 429 or 401 on one account invisible to users, the pool-down alert on a real pool).
- Drop `psn_credentials` (and the legacy copy in `seedPsnPool`) one release after this ships.

**Watch out**
- `PSN_SECRET_KEY` must be the same in Production and Preview (pre is a copy of production) and never change.
- A route that reads the pool needs `047`; without it every PSN call fails (`docs/releases.md`).

---

## 2026-10-23 — PSN improvements spike: scaling, a pool of service accounts, Exophase analysis (`docs/psn-improvements-spike`)

**Did** — Seven research and planning docs on PSN, written by another agent (OpenCode, in its
`happy-koala` worktree) and kept here at the user's request, indexed in `docs/README.md`: how the
single NPSSO copes with sign-up peaks (`psn-scaling-and-rate-limits.md`), a pool of service
accounts and the sync UX (`psn-multi-account-pool.md`), growth to 100k users
(`psn-scale-roadmap.md`), operating up to 20 NPSSO with refresh and Telegram alerts
(`psn-account-operations.md`), two implementation briefs (`psn-implementation-brief.md`,
`psn-5-account-agent-brief.md`) and an analysis of Exophase's PSN model
(`exophase-psn-analysis.md`).
**Why** — A spike of PSN improvements the user wants to keep.
**Decisions** — Docs only, no code. Copied as they were written; checked for secrets first (only
empty or placeholder values).
**Open** — Nothing in them is decided or built; read `CLAUDE.md` → PlayStation (one app account,
"do not automate Sony's sign-in") against them before implementing anything.
## 2026-10-20 — A profile's public card and link preview (`feat/profile-og-image`)
## 2026-11-15 — PSN phase 2: fast core and one call budget (`perf/177-psn-fast-core`, #177, epic #174)

**Did**
- `psnTitlesCore` (the trophy list alone) is what pages and the score read; `psnLibrary` lays the background **enrichment** over it (played list, trophy sets of 20 more games a pass, IGDB art, 20 more completion dates a pass; `psn:enriched:v1`). `psnTitles` and `psnTitlesWithCompletion` are gone; `psnCompletion.ts` became `withCompletion`.
- `src/lib/psnCache.ts` (`psnCached`): live entry, else stale up to 7 days with a refresh after the answer, else fetch now or (`cold: 'background'`) 202. A lease per key across instances, negative caches `psn:private` (10 min, cleared on link) and `psn:notfound` (1 h), the refresh button once per 10 minutes.
- `src/lib/psnBudget.ts`: every request (played pages and `auth` included) takes one of `PSN_CALLS_PER_WINDOW` (600 / 15 min, `attemptLimit.ts`); background work (`psnBackground`) only 450. `PsnBusyError` → 429 `busy`; `PsnSyncing` → 202 `syncing` (`src/lib/psnErrors.ts`). Sony's code `2138635` counts as a rate limit; two refusals write `psn:cooldown` (60 s, every instance).
- The year (60 days, streak, heatmap) is one cached entry built in the background; `usePsnRecentTrophies` waits out a 202. The summary costs 2 (game count from the core) and answers `syncedAt` / `nextSyncAt`, shown under the home's PSN profile (`MainPageProfilePsnSync`, nine languages).
- Split per-game caches: `psn:defs:v1:<npwr>:<lang>` (everyone's), `psn:earned:v1:<account>:<npwr>:<lastTrophyAt>` (no language), groups the same; `splitRead` reads the defined half again when a DLC id is missing. `steamCache.ts`: `readCacheEntry`, `takeLease` / `dropLease`, PSN rows kept 7 days past expiry. `runLater` = `after()` or at once outside a request.
- Measured (`psnCallBaseline.test.ts`, rewritten for phase 2): **cold home 9 calls (500 games) / 10 (1,000)**, was 356 / 709. Table in `docs/platforms/psn.md` → Fast core and call budget; rules in `CLAUDE.md` → Platforms and `docs/performance.md`.

**Why** — issue #177: a cold profile cost ~300 Sony calls on one shared account; stale data and a 429 must never blank a page.

**Decisions**
- **A lease row, not `pg_try_advisory_lock`** (the issue's wording): a session lock holds one of the pool's 5 connections for the whole Sony fetch while the budget's own queries need the pool; a row that expires holds nothing and frees itself if the instance dies. No migration (it is a `steam_cache` row), and the budget reuses `signup_attempts` through `reserveAttempt(…, max)`: **no migration in this phase**.
- Background work has no queue yet (phase 4): `after()`, deduped per key in the instance and by the lease, a failed one waits 30 to 90 s (jitter) before the next visit may start it again. The score fill already stops a pass on `busy` and resumes on the next.
- `psn-score` 300 → 200 games / 15 min, to fit under the background share (450 calls).
- `X-RateLimit-Next-Available` cannot be read: psn-api returns only the body (checked in `node_modules/psn-api/dist`), so the cooldown is a fixed 60 s.
- The 429 `busy` code is read by the client as the generic failure with a retry (no new text); the friendlier words are phase 5 (#180).

**Open**
- The first visit's library has no play time and DLC games no completion date until the background pass lands (a later read); totals of hours grow over a few passes (20 games each).
- The score reads defined trophies in English, pages in the reader's language: a second defined read per game for non-English readers.
- Check on pre with a real account: the 202 for the year, the "Updated … / next update …" line, and the per-minute `[psn] calls` log.

**Watch out**
- Running jest locally picks up `.claude/worktrees/*` (another agent's checkout inside the repo): use `--testPathIgnorePatterns .claude --modulePathIgnorePatterns .claude`. CI does not have it.
- A route that calls `psnLibrary` / `psnSummary` must handle `PsnSyncing` and `PsnBusyError` through `psnFailure`.

---

## 2026-11-15 — PSN verification as a dialog (`feat/176-psn-verification`, #176)

- **Did:**
  - The verification panel left the PSN card. In the card's head, the `Tag` ("Sin verificar" / "Verificada") sits beside the platform's name, and "Verificar cuenta" sits beside "Desvincular" (`UserPlatformCard`'s new `badge` and `extraAction`, replacing `notice`). The welcome keeps both on one line (`PsnVerification`).
  - That button opens `PsnVerificationModal` (`md`): the code, Copy, "Open my PlayStation profile", "Later" and "check".
  - The welcome's PSN step gets the same line.
  - `usePsnVerification({ active })` asks for the code only while the dialog is open.
  - `verifiedNote` is gone from the nine languages. `counts` became "Why verify it?" (`PsnVerificationWhy`, under the code): anyone could link any public profile and pass its trophies off as theirs, so only a proven account adds Vault Points (one user per account), and only the About Me is read, once, with no password and no sign-in. The owner asked for a fuller why (2026-11-15).
- **Why:** the owner, on the real page: the open panel made the PSN card taller than the others in its row.
- **Watch out:**
  - The profile link sits in the body, not the footer: the guard refuses a ringed button in a dialog's footer (#132).
  - A local dev server that cannot reach Google Fonts draws every page in "Barlow Fallback", which looks bold. The fix is restarting `npm run dev`, not code. The log says "Failed to download Barlow from Google Fonts".

---

## 2026-11-15 — PSN phase 1: verify the account; only verified PSN counts in Vault Points (`feat/176-psn-verification`, #176, epic #174)

**Did**
- `migrations/046_psn_verification.sql`: `users.psn_verified_at`, `psn_verification_code`, `psn_verification_expires_at` and a **partial unique index on `psnaccountid` where verified**. Idempotent. **Not applied by the agent: pre first, before this merges; production before the release** (`docs/releases.md`).
- `src/lib/psnVerification.ts` (code `CV-` + 8 characters, 24 h, normalise, `aboutMeHasCode`), `psnAboutMe` in `psnClient.ts` (`psnCall('profile', …)`, never cached), `/api/psn/verify` GET / POST / DELETE (`psn-verify` limit 6 per 15 min; `no-code` 409, `not-found` 422, `taken` 409, `private` 403, `rate-limited` 429, put in words by `psnVerifyError`).
- Plumbing: `userRecord`, `tokenFields` / session (`psnVerified`), the public profile (`psnVerified`), `useCheevoUser`. Linking or unlinking PSN (user and admin) clears the verification in `platformLinks.ts`.
- Admin: "Clear verification" on a user's PSN row (`DELETE /api/admin/users/psnVerification`, `requireAdmin`, `clear-psn-verification` in the log).
- **The Vault gate**, `src/lib/vaultGate.ts`: `PSN_VERIFIED_JOINED` is part of `LINKED_ACCOUNT` (lists, `vaultTotals`, streaks, teaser, weekly snapshot) and `psnVerifiedFor` goes on every `score_periods` / `vaultMe` read. `RULES_VERSION` 3 to 4. `scoreRefresh` is untouched.
- UI: `PsnVerification` (account page's PSN card through a new `notice` slot of `UserPlatformCard`, and the welcome's PSN step), `usePsnVerification`, `PsnUnverifiedLine` (rankings' level card, home's Vault card), a "Verified" tag on the public PSN chip. Nine languages, `/privacy` and `/terms` updated.

**Why** — the owner's decision of 2026-11-14 (issue #176): competitors verify, so the rankings must not count trophies of an account someone does not own.

**Decisions**
- The issue's decisions win over the spike: no `PSN_RANK_REQUIRES_VERIFICATION` flag (always on), no grace period; linking stays non-unique.
- The gate is in the **reads**, not in the scoring, so verifying shows the points at once with no Sony read and the rankings routes still call no platform. A test per reader pins the clause; the admin's balance table reads raw on purpose.
- `taken` is checked before the Sony read (cheap, and saves a call), and the index's `23505` is caught as the same `taken` for two users at once. The UPDATE is keyed by the code that was checked, so a code replaced meanwhile is `no-code`.
- A check that succeeds, or that Sony failed to answer, is not counted by the rate limit; a wrong one is. The session `psnVerified` decides whether the code is asked for at all (asking makes one).
- Verifying or clearing calls `markRankingVisibilityChanged` (best effort) so the five-minute global cache does not show stale standings.
- The code is stored in clear in the row (like the spike); it is a one-shot proof bound to the user, not a secret, and it is never logged or put in a URL.

**Open**
- The owner applies `046` to pre, then verifies their own test PSN account by hand.
- `RULES_VERSION` 4 makes each user's next refresh score their games again (PSN reads included, at `PACE`); this is what the issue asked for.
- Existing PSN users drop to 0 PSN points until they verify (and the home's Vault card shows only the line when PSN was all they had).
- The account page's PSN card is taller while unverified; the other cards of the row stretch to it.

**Watch out** — a new query that sums `score_games` or `score_periods` must carry the gate. `migrations/046` must be in place before this code: `userRecord` reads `psn_verified_at` on every signed-in request.

---

## 2026-11-14 — PSN phase 0: the call baseline (`chore/175-psn-call-baseline`, #175, epic #174)

**Did**
- `psnCall(fn, call)` now names the Sony endpoint and counts every request under it (`src/lib/psnCallStats.ts`): per function and per minute, in memory, a log line per busy minute, no ids or secrets. The `played` pages and the token exchange (`auth`) do not go through `psnCall`: they are counted by hand, behaviour unchanged. `recordPsnCall`, `psnCallTotals`, `psnCallsPerMinute` are what phase 5 builds on.
- `src/lib/psnCallBaseline.test.ts`: the real `psnClient` against a fake `psn-api` (`test-utils/fakePsn.ts`) and an in-memory cache with real TTLs and in-flight sharing (`test-utils/memorySteamCache.ts`). No network, no database. `PSN_BASELINE=1 npx jest src/lib/psnCallBaseline --coverage=false` prints the tables.
- "Call baseline" section in `docs/platforms/psn.md` (model, tables, wins); the `psnCall(fn, …)` rule in `CLAUDE.md` → Platforms.

**Why** — phases 2 to 4 promise "a cold profile in about 10 calls" and "no Sony call in a read"; this is the yardstick.

**Baseline** (500 / 1,000 games; model in `docs/platforms/psn.md`)

| scenario | 500 games | 1,000 games |
|---|--:|--:|
| cold home (summary, library, latest, 60 days, year) | 356 | 709 |
| of which per-game fan-out (`gameTrophies`) | 280 | 560 |
| of which `sets` lookups | 70 | 140 |
| background score fill, on top | 790 | 1,580 |
| refresh after 15 min, nothing new | 6 | 9 |
| refresh, one game with a new trophy | 8 | 11 |
| navigation home, game (this year), game (old), library, warm | 0, 2, 4, 0 | 0, 2, 4, 0 |

The ~300 is the per-game fan-out: 2 requests (defined trophies + earned) for each game in the completion dates, the latest 3, the last 60 days and the last year. Top wins for #177: share the defined trophies and groups across users; the year and streak need only the earned request; key the earned side without the language; detect change from the summary instead of re-reading titles and played every 15 min (and drop `titleCount`); move the `sets` lookups off the first read and put `played` and `auth` under the budget.

**Decisions**
- The per-account vs per-IP 429 check needs a second account and Sony: not done here. Moved to phase 3 as a point in #178.
- Counted per Sony endpoint, not per reader (`recent`, `history`, `score` are readers that fan out into `gameTrophies`): the table attributes them by code path. An origin tag is left to phase 5 if it needs one.
- The `played` pages and `auth` are counted but not wrapped in `psnCall`: wrapping would add a budget, a deadline and a retry, a behaviour change this task must not make.
- The numbers are asserted in the test from the fake library's shape, so a phase that changes a call count has to update the test and the table together.

**Open** — the model (70 % played, 25 % in the year, 20 % DLC) is a guess shaped on the spike's figures, not a real account's; check one real profile with the new per-minute log when convenient. The log is per instance and in memory (a restart empties it).

**Watch out** — `psnCall` takes the function name as its first argument now. `upstreamCount` still counts the day's total across instances; `psnCallStats` is the detail.

---

## 2026-11-14 — Dialogs review, part H: details seen rendered after G (`fix/165-dialogs-review`, #165)

**Did** — H1 to H12 of the issue, from what the owner saw rendered. Nothing could be seen rendered by this session (no account, no sign-in), so all of it is checked by tests, the build and the compiled CSS (`short:sticky`, `short:overflow-visible`, `short:hidden`, `short:overflow-y-auto` are in it).
- *H1.* `Modal`'s body is `flex-1 min-h-0`: a full-screen sheet (`lg` / `xl` / `2xl` below `sm`) keeps its footer at the bottom. The `sm` / `md` sheets have no fixed height, so they are as before (a test pins the classes).
- *H2.* A `Modal` with a `toolbar` scrolls **as a whole on `short:`** (the panel `short:overflow-y-auto`, the body `short:flex-none short:overflow-visible`, the footer `short:sticky short:bottom-0`), so the head and toolbar go away with the list; `GamePicker`'s help line is `short:hidden`; `AddGameModalPlatforms` (the picker's chips) is one row with `useScrollFade` at every width. The showcase picker and the location dialog have a toolbar too and follow the same rule.
- *H3.* `GamePickerTile`'s button is `w-full` and the art `absolute inset-0 object-cover`: the tile's width no longer depends on its title and the art covers the square whatever its ratio.
- *H4.* `MainPagePeriodStats`: "this week" is today and the 6 days before, "last 30 days" today and the 29 before, keyed by `utcDay` (the card and the dialog read the same list). Test with `TZ=Pacific/Auckland` and a fixed clock.
- *H5.* The day button's mark and weekday have `gap-1.5`, as the tabs.
- *H6.* `RecentAchievementRow` uses `FadeImage` with the placeholder tile as its `fallback`, so a badge that does not load leaves the same tile as a row with no badge, never a hole.
- *H7.* New `hooks/useStepFocus` (+ test): below `lg`, opening a day (period dialogs) or a game (showcase picker) moves the focus to its heading (`tabIndex={-1}`), and "back" returns it to that item's button (`data-step-key`). Only when the focus was lost, so on `lg` the arrows keep their place.
- *H8.* New `pinnedGames.pickToPin` ("Pick games to pin them") in the nine languages for `PinGameModal`; the other callers' prompts were already their own.
- *H9.* `PerfectGameOrderRow`: `PlatformLogo` for every platform (RA included, with its name) and, for RA, a `Tag` that says Hardcore (`hardcore` tone) or Softcore (`muted`), in words. The warning-coloured dot is gone.
- *H10.* `groupGameAchievementsByPeriod`: weeks are Monday to Sunday, the last one the current week (it was the 7 days ending today, so it started on whatever weekday today is). Test with a fixed Sunday.
- *H11.* `AuthPage` holds the forgot-password dialog (`forgotOpen`, `LazyWhenOpened`, the dynamic import); `LoginUserForm` takes `onForgot`. The form under the phone / desktop switch unmounts when the window crosses `lg`, the dialog and its typed email do not (test that crosses the breakpoint).
- *H12.* "N pts" with a count is `plural(n, T.plurals.points, lang)` in `RecentAchievementRow`, `AchievementGrid`, `GameInfoTable`, `GameCompareTableRow`, `LibraryDetailList`, the landing's sample and `pinnedView` (new `lang` argument, default `en`). Kept as the abbreviation where it is a unit beside a figure or a range (`MainPageBestPeriod`, `RaGameItem` "x/y", the pinned tile's unit label). `RecentAchievementRow` has `focus-ring`.

**Why** — the owner's pass over the dialogs at 2560, 1920, 1280, 800x450, 760x360 and 390 after G.

**Decisions**
- H2: scroll the whole panel on `short:` only for dialogs with a `toolbar`, in `Modal` itself, rather than moving the toolbar into the body in `GamePicker` (it would have needed a JS media query) or only tightening the head (it still left the list under 100 px). The close button scrolls with the head there (Escape and a scroll up still close it); change it to sticky if the owner minds.
- H4 keeps the UTC day keys the rest of the home uses, so the week is a UTC calendar window; the average per day still divides by 30.
- H7: the focus goes to the heading, not the back button, as the issue's first option; Shift+Tab reaches the back button.
- H9: the tag says "Hardcore" / "Softcore" in full (no new string, `achievement.hardcore` / `softcore`), not "HC" / "SC", which a screen reader cannot read.
- H12: the plural form ("25 points") is longer than "25 pts"; the rows it sits in (`RecentAchievementRow` at half the right pane's width) have room, but it is the thing to look at on a narrow card.

**Open** — to see rendered: pin game, add game, hide games and favourite game at 760x360, 800x450 and 390 (H2, H3: tiles in two columns at 390); hidden games at 390 (H1: footer at the bottom); the week and month at 390 with the keyboard or a screen reader (H7); the perfect-games order with one RA hardcore, one RA softcore, Steam, PSN (H9); the game chart's week labels (Mondays, H10); sign-in at 390, open forgot, widen to 1280 (H11).

**Watch out** — most files in the working tree are CRLF (`core.autocrlf`); a scripted multi-line replace must normalise line endings first. `PeriodAchievementsDay` and `ShowcasePickerModalDetail` take a `headingRef` that is only meaningful with `useStepFocus`.

---

## 2026-11-14 — Dialogs review, part G: hide games in bulk, the period dialogs as two panes (`fix/165-dialogs-review`, #165)

**Did** — two commits for the owner's review of the branch (G1, G2). Nothing could be seen rendered with real data (no account, no database), so both are checked by tests, the build and the compiled CSS only.
- *G1.* `HiddenGamesModal` has a "Hide games" button in its footer that opens the shared `GamePicker` in multi mode (`excludeKeys` = the hidden games' keys; the picked ones go in with `candidateIconUrl` as their image, as a full URL). New `HiddenGamesContext.hideGames(games)`: optimistic, one `POST /api/hiddenGames` per game (the route takes one), **one toast** (`toast.gamesHidden`, or `toast.gamesHideFailed` when any failed), and only the refused games roll back; they come back as the failed list, so the picker keeps them picked and shows its inline error. `hideGame` shares the POST (`postHidden`). New strings `userPage.hideGamesButton / hidePickerHint / hideSelected / pickToHide / hideError` and the two toasts, in nine languages.
- *G2.* `PeriodAchievementsModal` (week, month, any stretch) is `xl` with two panes from `lg`: `period-achievements-days/` (a button per day, newest first and chosen on open, weekday and date through `formatWeekdayDay`, the count in its plural, an upright `DataBar` as long as its share of the busiest day, `aria-pressed` plus a `TabMark`, arrows / Home / End move the focus) and `period-achievements-day/` (the chosen day: head with its count and points only when every row is RA, then `period-achievements-game-group/` per game: cover, title, platform logo and console once, its achievements as a grid through `RecentAchievementRow showGame={false}`, each still a link to its game). Split with `shadow-hairline-l`, no card. Below `lg` the same as steps (days, then a day with a back button), like the showcase picker. The footer keeps the period's total. `DayAchievementsModal` (the heatmap's day, still `lg`) uses the same `PeriodAchievementsDay` (`hideHead`, its awards in `above`, the awards' JSX extracted to `day-achievements-awards/`). The grouping (day → game → achievements) is `utils/periodDays.ts` with tests. New `dayModal.back` and `dayModal.daysLabel` in nine languages. Tests for each new part and the util; the period and day tests adapted.

**Why** — the owner: no way to hide more games from the hidden games dialog; the month dialog was ~30 day blocks in one column, taller than wide, repeating the game's name on every row and leaving half the rows' right side empty.

**Decisions**
- One request per game, **sequentially**: the route accepts one, and every save rebuilds the user's `score_periods`, so parallel POSTs would race. A batch route was not added (the brief said one per request is fine).
- Partial failure: the saved games stay hidden, the failed ones roll back and come back to the picker (as `AddGameModal` does); the toast is the error one only, since "never both for the same outcome".
- Arrow keys move the **focus**, not the choice: selecting on arrow would, below `lg`, swap the pane under the user's hands. Enter or a click chooses.
- Inside a day, the games go in order of their latest unlock (newest first) and a game's achievements newest first, as the days themselves.
- The panes' height is `max(16rem, min(44rem, 85dvh - 13rem))`: the 44rem cap keeps the dialog (head 5rem, footer, paddings about 13rem) at about 870 px against its 1024 px width at 2560x1300 and 1920x1080; it is the number to tune if the owner sees it taller than wide.
- The heatmap's day stays `lg` and one pane (it is one day; the issue only asks it to share the right pane).
- The hairline between awards and the achievements in the day dialog was dropped (the gap carries it).

**Open** — the owner should look at both rendered: week and month at 2560x1300 and 1920x1080 (the height rule), 1280x800 and 390 (steps and back button), the days list with 30 rows (scroll fade, arrows), a month that mixes platforms (no points), a Steam-only day. On a phone the focus is lost when a day is tapped (its button leaves the screen), as in the showcase picker. `rebuildPeriods` runs once per game in a big batch (hiding 30 games is 30 rebuilds): a batch route would fix it if it is slow.

**Watch out** — `PeriodAchievementsDay` is also the whole body of the day dialog, so its scroll box only scrolls from `lg` and when its parent has a height (the period grid gives it one; the day dialog's body scrolls instead). `RecentAchievementRow` is also used by the public profile's recent unlocks: `showGame` defaults to true.

---

## 2026-11-14 — Dialogs review, round 2: sections E and F of #165 (`fix/165-dialogs-review`, #165)

**Did** — five commits on top of the first four, from the owner's per-dialog review of 2026-11-14 (E) and what he saw rendered (F). Built from the issue, no canvas round; nothing could be seen with real data (no account, no database).
- *E1 + E10 + E11 + F4 + F5, the period dialogs.* **Best week was off by a day east of UTC**: it built its seven days from a local Monday. Week and Period are now **one dialog** (`PeriodAchievementsModal`, with `hint` and `empty`); the best-week card filters its unlocks with `utcWeekDays(monday)` (`utils/dates.ts`, `Date.UTC`) and `WeekAchievementsModal` is deleted. Tests: `utcWeekDays` under four `TZ` values, and `MainPageBestPeriod` under `Europe/Madrid` (the Sunday 11th in, the Sunday 4th out). Day heads are `formatWeekdayDay` ("Friday, Nov 13": the weekday with only its first letter in capitals, then the one date format; `upperFirst` for a month title) instead of CSS `capitalize` and a hand-written long date with the year; footers and heads are `Facts` with `plural(…, T.plurals.achievements)`, new `plurals.completions` and `plurals.points` (nine languages) so "1 logros" and "1 pts" cannot happen there; the progress chart's dialog title takes the text already in case. The Day dialog is two columns like the others, its chips are `Tag`, the corner badge on an award is `bg-bg-main` with a `text-hardcore` / `text-success` icon (no `text-black` / `text-white`), hardcore is `text-hardcore`, the award picture's `alt` is empty. **A list that mixes platforms shows counts and no points** (a total that leaves the Steam rows out was a lie). `dayModal.achievements` and `dayModal.completions` are deleted.
- *E2 + E3 + E7 + E8 + E9 + the rest of E10 and E12.* Location lists, searches (translated name, English name, code, ignoring accents) and sorts countries in the reader's language through `utils/countries.searchCountries` and one `country-list/CountryList` (the admin's editor uses it, in English); `LocationModal` uses `useSaveProfileField` and a `SearchInput` in the Modal's toolbar. Avatar `xl` → **`md`** (one column, buttons are `Button`), AI export `lg` → **`md`** (Download is `Button variant="secondary"`), `LayoutModal`'s panes use `85dvh`. Language and gender are `ChoiceCards` (native radios, arrows work) **with a Save**; RA login has `Field`s, a `PasswordInput` for the key and its primary in the `footer` with a `quiet` Cancel; edit profile and admin create use `PasswordInput`; busy buttons are `Button loading` (pin game, add game, group, edit profile, change password, delete account, avatar link, admin edit / create); `GameHashesModal` reads through `useGameHashes` (`useRetryingRead`, `ErrorRetry`), its labels are `Tag`s in sentence case, its copy button is an `IconButton` that says "Copied" in a `role="status"` (new `gameInfoPage.hashesCopied`); `PinAchievementModal` posts through `usePinRaAchievement`, has its own `gameExpanded.pinError`, rows with `focus-ring`, the description (two lines), points in the plural, `col-span-full` empty state; `ForgotPasswordModal` posts through `useForgotPassword`; **edit profile** has one sentence per field (`fields.name.title/newLabel`, `fields.email.title/newLabel/confirmLabel`: no more "Editar Usuario"), asks the username once, and toasts on save instead of an inline success plus a `setTimeout` (the hook `useSaveProfileField` takes an `extra` for the password). The perfect games' order says "Done" and tells that the order is saved when it closes (`cards.done`, `cards.reorderMasteredHint`); the phone menu entries are `Link`s with `aria-current`; `ThemeModal`'s hint and the search groups' titles are `Facts`. Unused strings deleted: `editProfileModal.success` and the old `title` / `newLabel` / `confirmLabel`, `deleteAccount.deleting`, `passwordReset.sending`, `userData.favoriteGameNoResults` / `NoGames`.
- *E4 + E5 + F6, the picker and the toolbar.* **`Modal` has a `toolbar`** between the head and the scrolling body (design-system.md, a catalogue specimen, `Modal.test`, and a guard rule: no `sticky` in a file with a `<Modal`, `LayoutModal`'s preview apart). **One `GamePicker`** (`game-picker/GamePicker.tsx`, `hooks/useGamePicker`, `-footer`, `-id-row`) is pin game, add game (several, confirmed together, failures kept chosen) and favourite game (one, saved at once, the current one on top with a danger `Button`). `utils/raGameId.parseRaGameId` (+ test) is the one "paste an RA id or link"; `SearchModal` uses it. `GamePickerRow` is deleted. `Modal` also stopped taking the focus from a field with `autoFocus` (React focused it on mount, then the dialog's effect moved it to the panel). Showcase picker (F6): the search and one row of platform chips (`useScrollFade`, never two rows) are the toolbar, the right pane is a hairline (`shadow-hairline-l`, new token) instead of a ringed card, and the panes are `lg:h-[max(16rem,calc(85dvh-19rem))]`.
- *E6, one achievement window.* `achievement-window/AchievementWindow.tsx` is the shell (head through `Modal`, marks row, `Figure` row of 1, 2, 3 or 6, sections); `AchievementModal` (RA) and `AchievementDetailModal` (Steam, PSN, Xbox) are adapters; the detail window lost its padded head, its invisible `border-bg-header` dividers and its hand-drawn guide chips (library `Button`s now), and a rarity nobody knows is left out instead of "—". `AchievementWindow.contract.test.tsx` runs both adapters for the four platforms. `docs/platform-shells.md` says so.
- *F1, F2, F3.* Each theme states `color-scheme` (`dark` base, `light` in the light list) and `scrollbar-color` from `--ink`, pinned in `themes.test.ts`. **Flags:** Twemoji Country Flags, `public/fonts/TwemojiCountryFlags.woff2` (78 KB, taken from `country-flag-emoji-polyfill` with `npm pack` in a scratch folder; not a dependency), `@font-face` with the regional indicators' `unicode-range`, first in `--font-sans` / `--font-display`; credit (CC BY 4.0) in the README; the reasoning in `docs/performance.md`; `designTokens.test.ts` pins range, stacks and file. **Heatmap:** a day with unlocks is a `<button>` (`aria-label` "13 Nov: 1 achievement", `focus-ring`, tooltip on focus), arrows / Home / End move between them in calendar order; the empty cells stay `aria-hidden` divs, so the DOM is the active days, not ~370 buttons; the root is `role="group"` (an `img` hides its children).

**Why** — the owner's review of every dialog after parts A to D, and what he saw rendered.

**Decisions** — taken without the owner:
- **Language and gender are "pick, then Save"**, not "close on the first pick": native radios fire `onChange` on an arrow key, so a pick-and-close group would save (and close) on the first arrow. The landing's language switch is now two clicks.
- **The flag font loads on every system**, also those with their own flag emoji, so flags look the same everywhere (the polyfill package only injects it where flags are missing; the owner asked for a static `@font-face` with `unicode-range`).
- **The week card keeps the UTC Monday** and the dialog follows it; the day heads are still local calendar days of a UTC key (as before).
- **F5: no points at all when the list mixes platforms** (the other option, labelling them "RA points", would need a string in nine languages and still show a partial total).
- **Heatmap: buttons only for days with unlocks**, arrows go to the previous or next *active* day (not a 2-D grid walk): cheaper (≤ the active days) and what a keyboard user wants.
- **Hash labels**: Redump and TOSEC are `info` tags, No-Intro `success`, any other label muted in sentence case; their own `redump` / `tosec` hues are not used any more.
- **Favourite game now suggests what is played and wanted** (the picker's suggestions) instead of the first 8 titles A to Z, and shows covers, not rows.
- **Pin game has no Cancel** (the corner ✕ closes, as Add game always did); its chosen games are chips in the fixed footer, never at the end of the scroll.
- **`PeriodAchievementsModal` takes `hint` and `empty`**: the week is a use of it, not a second component.

**Open** — look at it on the branch (2560, 1920, 1280×800, ~800×450, 390): the **showcase picker's pane height** (`calc(85dvh-19rem)` is a measured guess for head + toolbar + footer; check it fills the dialog at 2560×1300 and does not crush at 1280×800); the **GamePicker** in the three places (the toolbar with the hint under the search; "Add to showcase" is separate); **Day / week / period** heads in Spanish ("Viernes, 13 nov") and the best week's total against its card in Europe/Madrid; the **location list** in Spanish and the **flags on Windows** (Chrome and Edge, they should now be pictures); the **language and gender dialogs** with the keyboard; **achievement windows** for RA, Steam, PSN and Xbox side by side (the badge is the 40 px icon of the head); a **dark theme's scrollbars** in Chrome and a date input; the **heatmap** with Tab and the arrows. `GameHashesModal` now retries a 5xx or a lost network in the background (about 5 attempts, minutes) before the error shows: the library's behaviour for every GET, but longer than the old one-shot read. Not seen rendered at all: the admin panel unlocked, group dialogs, pin achievement, perfect games' order, the game chart, forgot password. Not done: nothing of E1 to E12 or F1 to F6; `N pts` in list rows and tables is still `pointsShort` (the figure and the period heads take the plural).

**Watch out** — `uiGuard.test.ts`: the pickers list now names `game-picker/GamePicker.tsx` (the three wrappers are not Modals themselves) and the sticky rule has one named exception (`LayoutModal`'s preview). A component whose name ends in `Modal` or `Dialog` cannot be imported statically (`GamePicker` is named so on purpose). `globals.css`'s `:root, [data-theme]` block is parsed by `themes.test.ts` (it reads `--tokens: n n n;` only, so `color-scheme` and `scrollbar-color` there are safe). Translations files are CRLF on disk here: a script that inserts a line must keep it. The sizes, old to new, of this round: AvatarModal `xl` → `md`, GameAiExportDialog `lg` → `md`; the rest of the table of the first round holds.

---

## 2026-11-13 — Dialogs review: size by kind, showcase picker, admin panel, achievement window (`fix/165-dialogs-review`, #165)

**Did** — four commits, one per part, from the owner's review of the dialogs on pre (v1.7.350). Built straight from the issue, no canvas round (the owner asked).
- *A, size rule.* Written in `docs/design-system.md` → Dialogs (a table by kind) and one line in CLAUDE.md; `uiGuard.test.ts` now refuses a `<Modal` with no `size` (a `placement="top"` panel apart) and a picker that is not `xl`/`2xl`. `Modal` already scrolled its body under a fixed head and footer; added only `sm:max-h-[85dvh]` (it was 92dvh) and a **full-screen sheet below `sm` for `lg`, `xl` and `2xl`** (`h-dvh`, no radius; `sm`/`md` stay a sheet from the bottom). Sizes, old → new, of the 36 files with a `<Modal` (35 dialogs and the catalogue's specimens): AchievementModal (RA) xl → **lg**; AchievementDetailModal md → **lg**; GameAchievementsProgressChartModal md → **lg**; GameHashesModal md → **lg**; GameAiExportDialog md → **lg**; ShowcasePickerModal md → **xl**; PinGameModal md → **xl**; PinAchievementModal md → **xl**; FavoriteGameModal lg → **xl**; HiddenGamesModal lg → **xl**; AvatarModal md → **xl**; PerfectGamesOrderModal md → **xl**; AdminPanelModal xl → **2xl** (open; `md` while locked, as before); DeleteConfirmDialog and HideGameButton (no size, so `sm`) → `sm` said out loud. Unchanged: AddGameModal xl, GroupModal xl/md and ThemeModal 2xl (the owner's), LayoutModal 2xl, Day/Week/PeriodAchievementsModal lg, SearchModal top lg, MobileNavModal top, and the confirmations and short forms (ChangePassword, DeleteAccount, EditProfile, ForgotPassword `sm`, Gender, Language, Location, PlatformUnlink, RaLogin, AdminCreateUser, AdminEditUser) `sm`/`md`. What read wrong at the new size: the single-column lists of PinGame, PinAchievement, FavoriteGame and HiddenGames are two columns from `sm` (and lost their own `max-h` scroll: the body scrolls); the perfect games' order is a two-column sortable grid (`rectSortingStrategy`); the avatar is two panes from `md` (the drop area, then errors, actions and the link).
- *B, showcase picker* (`showcase-picker-modal/`). `xl`; from `lg` two panes of fixed height (games left, the open game's achievements right), below `lg` the same steps as before (`hidden lg:flex` on the pane not in turn, so no JS breakpoint). Left: `SearchInput`, platform `Pill`s (only when more than one platform has games, with counts), rows with the full title in two lines, the platform's logo and name (`PLATFORM_NAME`) and the percentage through `Facts`, the open game marked (`aria-current`), games holding a pick ringed as before. Right: `ShowcasePickerModalDetail` (the game's title and its achievements, or an empty state "Pick a game"). Footer: `ShowcasePickerModalSlots`, the `SHOWCASE_MAX` places drawn: what the showcase holds as taken (dimmed, named), each pick filling the next place with a way to remove it, the rest `DropSlot`s that go back to the games; the "N selected / room for M" line and the primary button as before (the toast on save is `useShowcase.addMany`'s). New `T.showcase.pickGame`, `pickGameHint`, `platformFilter`, `slotsLabel`, `removePick` in nine languages, gender-neutral.
- *C, admin panel.* `2xl` open, `md` locked (flow untouched). `Tabs`: Users, PlayStation, Rankings, Log, one tab at a time with its own skeleton, loaded when it opens; the toolbar lives in the tab's head, no `sticky`. Users: search and "New user"; with no search the 10 most recent sign-ups (highest ids, see Decisions) in a dense `ui/dataTable` table (picture, name, id, email, linked platforms as logos, role, actions) under a soft fade (`scrollFadeClass`) and `ShowMore` "See all (N)"; a search shows every match. The list and its actions moved into `hooks/useAdminUsers` (the log into `hooks/useAdminActionLog`); `AdminUserCard` became `AdminUserRow`. PlayStation: `AdminPsnToken` is a list, `AdminPsnAccountRow` one row per app account (who, days left, until when, set by whom and when, "Renew" opens the NPSSO field). Rankings: the balance and the flagged tools in the table look. The **Xbox explorer is gone**: `admin-xbox/`, `useAdminXbox`, `useAdminXboxAchievements`, `/api/admin/xbox` and `/api/admin/xbox/achievements` (grep: nothing else called them; `XBOX_ADMIN_ONLY` and every user-facing gate untouched). Docs: `docs/accounts.md`, `docs/platforms/xbox.md`, `docs/architecture.md`.
- *D, the achievement window.* `AchievementModal` is `lg`, its head the Modal's own (the badge as `icon`, the name as `title` (a link to the game when there is one), the description as `hint`); under it the marks (favourite `ToggleButton`, showcase toggle, type, hardcore, when earned), six `Figure look="tile"`s in a row (the three from the detail are `loading` figures until it arrives), the recent unlocks in `AccordionItem` (no more ▲/▼), the last 4 comments with `ShowMore` (the rest 50 to a page, arrows as labelled `IconButton`s). Split into `achievement-modal-figures/`, `-unlocks/`, `-comments/` and `hooks/useAchievementDetail`. **One name for an achievement's and a player's true points**: `T.profileStats.truePoints` ("Puntos verdaderos") is read by the home card, the window and the rarest-earned rows; `achievement.trueRatio` and `cards.trueRatio` are deleted; Japanese "トゥーポイント" (a typo) is "トゥルーポイント"; row added to `docs/i18n.md` → Vocabulary. **Points plural:** `T.plurals.pointsLabel` (Point/Points, Punto/Puntos, pl and ru with their forms, ja one form) labels the figure, so "1 pts" cannot happen there; `achievement.players` is sentence case now. New `achievement.previousComments` / `nextComments`.

**Why** — the owner's review: most dialogs too narrow and too long, the showcase picker "super poco cómodo", the admin panel's sticky toolbar buggy and ugly.

**Decisions** — taken without the owner (he was away):
- Phone: only `lg`/`xl`/`2xl` are full screen; `sm`/`md` keep the bottom sheet (a confirmation full screen would be silly). The issue says "below `sm` a dialog is a full-screen sheet" without saying which.
- "Most recent sign-ups" is the highest `id`: `/api/admin/users` returns no sign-up date and the routes had to stay as they are.
- The empty places in the showcase footer go back to the games (the only useful meaning a click has there on both layouts).
- Avatar, perfect games' order and the three one-list pickers got `xl` as the issue's table says even though they are one list or one drop area: widened columns, not new panes (no detail to show for them).
- The admin PlayStation row is named "App account" (the status carries no account name); several accounts will need a name from the backend of #51.
- The achievement window's badge is now the 40 px `icon` of the head (it was an 80 px hero): the issue asks the head to go through `Modal`, whose icon is that size. The earned ring is gone, the unearned one is grey.
- Comments: pagination kept, but only inside "See all".

**Open** — nothing could be seen signed in (no real account, no database): look on the branch at 2560 / 1280×800 / 390 and the handhelds (AYN Thor ~800×450 and 760×360 were not shot: check the showcase's footer there, the body is short at that height) at: the showcase picker (profile, showcase), the admin panel (header menu; `2xl`, the tabs, the table and "See all" with 70 users), an RA achievement, and the pickers with two columns (pin a game, pin an achievement, favourite game, hidden games, perfect games' order, avatar). A throwaway page with fixtures was shot at 2560, 1280×800 and 390 (showcase, admin users and PlayStation, achievement) and deleted. Not done: `N pts` inside lines (list rows, tables) still uses the abbreviation `pointsShort` ("1 pts"), only the figure's label takes the plural; `AdminUsersTab` sorts on `id`, a `created_at` in the list would be the real "recent"; the Rankings and Log tabs were not shot.

**Watch out** — `.next/types` kept pointing at the deleted `/api/admin/xbox` routes until the next build regenerated it (a stale `tsc` error, not a real one). `uiGuard.pending.json`: `AchievementModal.tsx` left the `tag` list (the guard fails when a file stops offending). `AdminUsersTab`'s fade is a mask over the last row, so on a 10-row table it is short by design.

---

## 2026-11-12 — The new landing: the title screen with "Fondo" (`feat/136-landing`, #136)

**Did** — Canvas page 4 ("LandH1b", "LandPagina" with "Fondo", "LandMovil"), cut from `origin/develop` (with #129–#135, #134, #114/#115 in). One commit per point:
- *Shared art wall* (`refactor(ui)`): the covers' pool moved out of `AuthCollagePanel` into `utils/artWall.ts` (`ART_WALL_RA`, `ART_WALL_STEAM`, `WALL_TILTS`,
  `dealBothPlatforms`, tested); one drawing of a cover, `cover-tile/CoverTile` (frame, tilt, lazy, low priority, hides when dead), used by the sign-in's wall too.
- *The title* (`feat(ui)`): `BrandMark size="title" logoAfter`: the name as big as the screen allows (`clamp(4.5rem, min(13vw, 24svh), 16rem)`), the logo after it,
  under it on a phone, a `<wbr>` between "Cheevo" and "Vault" so a narrow screen breaks there while the text stays one word. Specimen in `/design`.
- *The landing* (`feat(landing)`): `LandingTitle` (the platforms with `Facts`, the `h1`, the tagline, the intro and the library's `Button`s, "Qué es CheevoVault",
  a nav to the rankings, how points work and the FAQ) over `LandingBackdrop` (22 RA boxes laid as the sign-in's wall, blurred, tinted with the accent,
  `.title-drift` there and back in 48 s, `.scanlines`, a fade in `bg-main`); then `LandingLibrary` (`Tabs` that filter six example games; `LandingSampleGame`:
  `GameCardBackdrop`, a 56 px cover, `LibraryPlatformBadge`, `ProgressBar`, `Facts`; a cover grid on a phone), `LandingGroups` / `LandingGroup` (shelf art header,
  `ProgressBar`, a strip with `useScrollFade` below `lg`), `LandingStreak` (the live streak in big in its tier beside `/racha`'s own `StreakChart`, picking works),
  `LandingPoints` (`VaultLevelBadge`, `VaultPlatformSplit`, `Facts`, the link to `/rankings/how`), `LandingFaq` (open `dl`, two columns) and `LandingClosing`
  rewritten (two `CoverReel` rows going opposite ways, no card). One stop button (`ToggleButton`, `data-motion="still"` on the page) holds the drift and the
  band; reduced motion holds them and hides the button. Example data in `landing-page/landingSamples.ts`, every example under `T.landing.example`. New strings
  in nine languages: `whatIs`, `howPoints`, `pointsTitle`, `pointsText`, `example`, `stopMotion`; `platformsLead` is gone. Deleted: `LandingHero`, `LandingBento`,
  `LandingFeature` and their tests, and the hero's place on the guard's radius list.
- *FAQ list* (`refactor(ui)`): with the landing on its own open FAQ, `FaqList` lost `split`, `lead` and `numbered` (every caller left passed `numbered={false}`),
  and `FaqListItem` its `index`. `/compare`, `/track` and `/rankings/how` render as before.
- *After the owner tried it (2026-11-13)*: the example groups' band is split between their games' covers with the album card's own piece, now `groups/group-cover-strip/GroupCoverStrip` (a cover too small for its slice is drawn at twice its size at most over a blurred copy, so RA's 96 px boxes stay sharp; the real album card gets it too); the Spider-Man group became "Juegos noviembre" (`T.landing.sampleGroupNovember`) with MediEvil and a Dragon Ball Z box from RA (114756, 103756: RA icons from the wall's pool, identified by eye), Marvel's Spider-Man (Steam 1817070) and, for Skate 3 (no picture on an allowed host: Xbox 360/PS3 only, RA has no PS3), its sequel skate. (Steam 3354750, `library_hero`, 429 KB, lazy); Pokémon is Ruby, Gold, Platinum and Colosseum (RA 104260, 105481, 104787, 068145); Fallout 4 (Steam 377160, 84 achievements) replaces Spider-Man in the library rows, Black Ops II now counts its real 35; "Qué es CheevoVault" sits in the middle with a bobbing arrow (`.hint-bounce`, still under reduced motion and the stop button; the legal line hides on `short:`); each section enters as it is reached (`ui/EnterOnView`, `useEnterOnView`: `.enter-rise`, hidden only after the script has seen it below the screen; checked with JS off, reduced motion and the stop button in Chromium and Firefox).
- *The owner's third round (2026-11-13)*: each section says what the feature does in three short points led by the mark (`T.landing.libraryPoints`, `organisePoints`, `progressPoints`, `pointsPoints`, nine languages; Vault Points now name the level and the rankings, from `docs/social.md` and the guide); the FAQ rewritten in plainer words, its third question now "What do I need to connect each platform?" (RA: username and own Web API key from Settings → Keys; Steam: sign in through Steam with Game details public; PlayStation: online ID with trophies visible to anyone, from `T.psn.connectHint` / `steam.privateProfileHint`), still the one list behind the `FAQPage` JSON-LD; the backdrop has 100 covers (40 different RA boxes, repeats are free) in place of 22; `Button size="xl"` (new, smaller on a phone and on `short:`) for the title's two ways in; the way down's arrow beside its text. RA covers in the example groups stay square icons: no box art, title or in-game picture of those games is in the repo, and RA's API needs a key (not used) and its site an anti-bot check (not bypassed); the missing ones are listed in the report.
- *The owner's fourth round (2026-11-13), after an analysis of the page*: the example streak's dates move so the one going on ends today (`streaksEndingOn`, the UTC day so server and browser agree; "ongoing" had ended on 2 Nov); "Free. No paid plan." under the title's two buttons (`T.landing.free`, hidden on `short:`); a sixth question, "Who can see my profile?" (the grid of two columns had a hole; it is in the `FAQPage` JSON-LD too, being the same list); the closing band fades into the page above and below (a mask, it had hard edges); the library's example is the same list with its tabs on a phone (the owner: "as in the app itself"; the three-to-a-row cover grid of "LandMovil" is gone); the groups' paragraph is gone (`organiseText` deleted: its three points said the same) and the rankings point is one line; a language button first in the top bar (`landing-language/LandingLanguage`: the language shown by its own name, opens `LanguageModal` lazily) for a visitor whose browser guessed wrong; the stop button moved down beside the legal line, smaller. **The owner would drop the stop button; it stays** because art that moves by itself for more than 5 s needs a way to stop it (WCAG 2.2.2): told to the owner, their call if the motion goes instead. Still open from the analysis, for the canvas first: a section that shows achievements (none on the page today), a rankings example in the Vault Points card, a way in while scrolling, better art for the two groups with RA's square boxes (needs the owner's covers). Seen and not touched: on a first visit the cookie card covers the title screen's intro (both sit bottom left). A wrong finding to not repeat: the "grey" first screen was the test browser's stored theme (`app-theme` in `localStorage`), a new visitor gets `dark`; check `localStorage` or use a fresh context before judging colour.
- *Round five (2026-11-13)*: the owner found the title's way-in block ugly with the "Free. No paid plan." line under the buttons: the line and `T.landing.free` are gone, and the block goes to the canvas (page 4, round 5: `LandEntrada`, with `LandLogros`, `LandPuntos` and `LandBarra` for the achievements section, the rankings in Vault Points and the bar on scroll, which the owner asked to see drawn first). The example groups now use IGDB boxes (`images.igdb.com`, already an allowed host, the project's source of covers): MediEvil, Dragon Ball Z: Budokai 3 (the owner's capture read "Dragon Ball Z: Budo…"), the real Skate 3 in place of its sequel, and the four Pokémon boxes, so no group shows RA's 96 px squares blurred in a tall slice. The image ids were looked up once with the local Twitch app; the page asks IGDB nothing.
- *Round five built (2026-11-13), the owner's picks on the canvas*: "Logro a logro" (`landing-achievements/LandingAchievements`, after the groups; canvas `LandLogros` B): a small game page of Call of Duty: Black Ops II on Steam (`LandingSampleGameHead`: its art, cover, title, platform, bar) with the game page's filters as `Tabs` (they work), "Ask an AI" (a link to sign-up: the export needs an account) and six real achievements (`LandingSampleAchievement`: Steam's icon, name and text in each language, from its schema in the nine, `T.landing.sampleAchievements`; Portuguese is English because Steam has none; Steam's global rarity as `RarityBadge`; earned ones dated relative to today). Vault Points gained the rankings slice (`landing-rank-slice/LandingRankSlice`, canvas `LandPuntos` B): a `SegmentedControl` for the period and four rows, the player's tinted "You", the others nameless (a grey bar, "another person" to a screen reader). The title's ways in are lower and longer (`Button size="xl"`: 52 px tall, one minimum width; the owner found the 64 px ones chunky), the tagline is in the display italic with no tracking (the wide-tracked lower case did not match the name), and the backdrop's foot fades out (a mask) so scrolling shows no edge. Not built: the bar on scroll (`LandBarra`), no answer yet. Both new sections first overflowed a 390 px phone (a grid track sized to its content): `grid-cols-1` and `min-w-0`, as the library.
- *The top bar (2026-11-13, the owner)*: `landing-top-bar/LandingTopBar`, out of the title screen and into the page so it can stick: the language, the links at the app bar's own size (`MainHeader`'s NavLink: 15 px semibold, secondary until hovered) and "Entrar" / "Crear cuenta" as `Button size="sm"`; clear over the title screen, on the app bar's frosted `bg-header` once the page moves (`hooks/useScrolledPast`, `useSyncExternalStore`, false on the server); a 0 px tall sticky wrapper so it lies over the title instead of pushing it; `short:` scrolls away as the app bar does; below `md` only the language and the two ways in (the links are in the footer). The title screen keeps its two big buttons; `#que-es` and `#faq` land under the bar (`scroll-mt-20`). `LandingNav` (public pages) is unchanged.
- *The library example, interactive (2026-11-13, the owner: "lo mismo que se ve en la main page")*: its rows are the home feed's `FeedGameCard` (`LandingSampleGame`), across the page (the section head is a `row` now, as the groups'). The three Steam examples open one at a time on what the home shows (`LandingSampleExpanded`: `GameExpandedLayout` with `SteamExpandedStats`, the unlocks chart, `RarestEarned` and the `BadgeGrid`), from every achievement of Fallout 4, Black Ops II and Inazuma Eleven read once from Steam's public schema and global percentages (`landing-page/sample-library/`: one data module, names per language, both loaded only when a game opens through `hooks/useLandingSampleAchievements`). Earned are the most common N at the owner's counts, dated from today; Black Ops II's agree with "Achievement by achievement". Two library props for it: `FeedGameCard`'s `expand` and `RarestRow.href` are optional (an example opens nothing / links nowhere). **Open:** Assassin's Creed Brotherhood (PSN) and the two RA games stay closed: their lists need the owner's RA Web API key (RA keys are per user, none on this machine) and the PS4 game's trophy set id (or the owner's PSN online ID to find it with the app's NPSSO). "How Vault Points work" left the top bar (`T.landing.howPoints` deleted; the points section keeps its own link).
- *Half and half, and the PlayStation example (2026-11-13, the owner)*: the library and the groups are back to half text, half example (`lg:grid-cols-2`, the
  head without `row`); the three groups stand one under another (the sideways strip and `useScrollFade` gone, the band `sm:h-40`). Opening an example hides
  the others until it closes, as the home feed does. In a half the opened game did not fit: `GameExpandedLayout` now lays out by its **card's** width
  (`@container`: three columns from `@3xl`, the ring across the top with the chart and the side panel under it from `@md`, stacked below), and so do the facts
  beside the ring (`GameExpandedStatList`, PSN's counts), since the home's column (two thirds at `lg`, about 620 px at 1024) had the same squeeze; its `fr`
  tracks are `minmax(0, …)`. Assassin's Creed Brotherhood (PS4) opens on its 51 trophies (`LandingSamplePsnExpanded`, the home's PSN pieces with no links),
  read once (with the owner's leave) from PSN with the app's account, which has the game (`NPWR11436_00`): names in nine languages, PSN rarity, icons on
  `image.api.playstation.com`; earned dated from 210 to 25 days ago, most common first, the platinum last. `useLandingSampleAchievements` became
  `useLandingSample(id, load)` for both. **Found:** Sony answers `pt-PT` in English for this game and `pt-BR` in Portuguese; the sample uses `pt-BR`, the app
  (`psnLanguage`) still asks `pt-PT`, so a Portuguese reader sees English trophy names: worth a fallback, not done. **Open:** the two RA examples stay closed;
  there is no RA key on this machine (keys are per user, in the database) and the owner has not given one.
- *Zigzag, the RA examples, the opened game held (2026-11-13, the owner)*: on a wide screen the sections alternate: the groups and the streak put their
  text on the right (`LandingSectionHead end`, which replaced the unused `row`; on a phone the text still comes first). Pokémon Gold (RA 576) and Super Mario
  Sunshine (RA 6049) open on their achievements (`LandingSampleRaExpanded`: the ring with points, the chart, the rarest earned where the home shows the pinned
  ones, which need an account, the badge grid in hardcore), read once from RA with a key the owner pasted for it, **not stored anywhere** (passed in the
  environment of one command); RA names them in English only. Their counts follow RA's real totals (72 and 148 achievements, not 49 and 70): 25 and 19
  earned, the same share, dated 60 to 6 and 90 to 20 days ago so the chart has them. `useLandingSample` now returns what its loader returns (`data`).
  Opening an example swaps the views as the home does (the list leaves, the game comes in): the home feed's motion moved to `utils/feedViewMotion`. The
  owner found the opened card too tall (about 600 px to 1,100 at 1440): picked among four ways (full width when open, 40/60, a capped grid), **the panel
  keeps the closed list's height on a wide screen (36.5rem) and the opened game scrolls inside**, as the home's column does, with the scrollbar's room kept
  and a fade where it is cut (`useScrollFade({ axis: 'y' })`, new). On a phone it still grows (a box that scrolls inside a page that scrolls is worse there).
- *Round six (2026-11-13, the owner)*: the library lost its platform tabs and its "Example" label (`LandingPage.test` now counts four labelled
  examples) for a seventh game, God of War Ragnarök on PS5 (`NPWR22392_00`, 48 trophies with its DLC group, read once from PSN; the global rarity comes
  from a public trophy hunter's list, as the app's account has no PS5 game; PS5 icons live on `psnobj.prod.dl.playstation.net`); `samplePsnTrophies` is now
  keyed by trophy set; the card's fixed height is seven rows (42.625rem). "Logro a logro" shows four achievements ("Ten thousand" and "Futurist" gone, in the
  nine languages; that change landed in the library's commit by mistake). Achievements now come before the groups, and the groups are **a try**: a band
  that slides across the page as the closing's covers do (`landing-group-reel/LandingGroupReel`, `.cover-reel-row`, 110 s a half, paused under the pointer
  and by the stop button, still and scrollable by hand under reduced motion, each group once for a screen reader), with two more groups (Resident Evil,
  Soulslike, Steam art; example figures). Revert that commit if the owner does not like it. The zigzag follows the new order: library left, achievements
  right, the band, streak left, points right. **Open:** "Mira cómo avanzas" needs a rework (the owner: a big "56 days" with nothing saying what it is);
  canvas first, as `docs/design-process.md` asks.
- *The band, more and slower; the streak on the canvas (2026-11-13, the owner)*: four more groups (Final Fantasy, Metroidvania, Roguelike, Yakuza; Steam
  art, every cover checked to exist), nine in all, so a half is wider than 2560 px with no repeat; 180 s a half (about 19 px/s, half the speed). "Mira cómo
  avanzas" drawn on the canvas (`LandRacha`, page 4, round 6: Hoy, A the streak explained, B your week, C your year); see `docs/designs.md`.
- *The streak, option A, and a backlog group (2026-11-13, the owner)*: "Mira cómo avanzas" rebuilt as the canvas's A: the text says what a streak is
  (`T.landing.progressText` / `progressPoints` rewritten in nine languages); the example names it ("Your streak" and `T.streak.pageSub` over the figure),
  the figure in its tier's colour, "From … to today", "Your best streak yet" when it is, and its days in `/racha`'s own `StreakCalendar` (today picked;
  picking a day says its count), the counts fixed per day (`streakDayCounts`). The best-streaks list left this section. Half and half only from `xl`: the
  calendar's thirteen weeks (about 504 px) do not fit half of a 1024 px page. **Then** the owner found it a one-to-one copy of their own `/racha`: the
  section now has its own `landing-streak-calendar/LandingStreakCalendar` (only the weeks the streak spans, each day's achievement count in its square in
  the streak's tier colour, the days outside it empty squares, nothing made up; one tab stop and the arrows; `T.landing.streakLegend` in nine languages),
  half and half again from `lg`. **Then, smaller** (the owner: too big, extras out, empty room on the right): one card, the figure (3rem) with its
  dates and the picked day on the left, the calendar beside it with its weeks sharing the width; no "best yet" tag, no repeated explanation. A tenth group in the band, "Pendientes" (`T.landing.sampleGroupBacklog`:
  Backlog, Pendentes, À jouer, Noch zu spielen, Da giocare, Отложенные, Do ogrania, 積みゲー): Baldur's Gate 3, Cyberpunk 2077, RDR2, The Witcher 3.
- *Always dark, no "Example" labels (2026-11-13, the owner)*: the landing and the sign-in carry `data-theme="dark"` on their root, so they are the
  dark violet theme whatever the visitor's browser or account picked (portals into `body`, such as `LanguageModal`, still follow the browser's theme);
  the example streak's figure and calendar are in the accent, not the 50+ tier's purple, which clashed (an exception written in `docs/design-system.md`);
  its left column sits at the top of the card, not centred; the four "Example" kickers are gone, and `T.landing.example` with them (nine languages).
- *No RA or Steam on the sign-in page (2026-11-13, the owner: "un poco lío")*: "Create account with RetroAchievements" and "Continue with Steam" are
  gone from both forms; `SteamSignInDivider`, `RegisterUserFormRa`, `useRaSignupCheck` and their strings (`registerForm.ra*` but `raUnavailable`,
  `steamAuth.or`) deleted. Server routes kept (Steam linking needs them). Steam-only accounts now get in through "forgot password" (`docs/accounts.md`).
**Where the drawing gave way to a rule** — No capitals: the platforms line, the name and the tagline are in their own case (drawn in capitals; the guard refuses
`uppercase`), the wide tracking kept. The name is `BrandMark`'s mixed case, the same signature as the bar and the sign-in; on a 390 px phone it fits one line (the
drawing broke "CHEEVO / VAULT", wider in capitals). "Iniciar sesión" is `T.landing.signIn` ("Entrar" in Spanish). No © year (the line is `T.landing.footer`). The nav's
"Preguntas" is `T.publicPages.faqTitle`.
**Decisions** — Example games and groups use covers the art wall's pool has: the owner's PS4 games show their Steam art, "Pokémon Sapphire" became Pokémon Gold,
the groups "Octubre" / "Noviembre" became "Assassin's Creed" / "Spider-Man" (month names would not translate); the figures are the owner's, and all of it says
"Ejemplo". On a phone the closing keeps its two rows of covers and both buttons (LandMovil still had the older blurred art and one button). The streak list's
caption ("the one you are on, in colour…") was left out: the list shows it. The backdrop uses RA's small boxes only (blurred, a Steam cover would only weigh more);
the closing band repeats eight covers per row, so a half is wider than 2560 px with 16 downloads in all.
**How it was seen** — `next dev` on port 3136 with a throwaway secret and no database, signed out in fresh Playwright contexts (touch on up to 1280 px): 390 × 844,
375 × 812, 1280 × 800, 800 × 450, 760 × 360, 1920 × 1080, 2560 × 1440 in Chromium, 1920 and 1280 in Firefox. No horizontal scroll at any size (one found and fixed:
the `sr-only` comma of `Facts` inside a sideways strip escaped it; the group card is `relative` now). The drift and the band move, stop with the button and stay
still under reduced motion, in both browsers.
**Open / watch out** — For the owner: 2560 px (the backdrop's covers are big and sparse, the drawing scaled up; the name is 256 px) and the Thor at 760 × 360 (the
footer line sits under the fold). The closing band's covers are lazy: a full-page screenshot taken without scrolling shows empty frames. The landing no longer uses
`LandingNav`, which stays in `landing-page/landing-nav/` for `PublicShell` and `SeoPage`. The example dates are 2026's: from 2027 they show the year.

---

## 2026-11-12 — Recently played off-centre and the handhelds (`fix/115-handhelds`, #114 + #115)

**Did** — Stacked on `feat/134-phone` (PR #161, not merged). One commit per point:
- *#114, the cause* (`fix(ui)`): the feed's rows carry `flex: 1 1 0` (`ROW_STYLE` in `RecentlyPlayedFeed`) and grow to the
  height of the profile column beside them (the home's grid stretches its row). Their content was centred by two CSS rules
  only, `.home-fit … > * > *` (≥ 1024 px wide **and ≥ 1000 px tall**, Overview open) and `.profile-recent … > * > *` (someone's
  profile). Anywhere else (a window under 1000 px tall: a 1080 screen with the browser's bars, the Steam Deck's 800) a profile
  column taller than the list stretched the rows and the content stuck to their top, with blank space under it. Why it came
  and went: it depends on the window's height crossing 1000 px and on the profile's height (which platform tab, the motto, the
  "now playing" card arriving, the recent achievements). Reproduced at 1920 × 950 with a taller profile: 0 px over the content,
  53 px under it in every row. Fixed in the shell: `FeedGameCard` is `justify-center` (open, the panel takes the spare room, so
  nothing changes), and the two CSS rules are gone. Not the scrollbar, fonts, fractional widths or breakpoints (all measured).
  The contract test checks the class on every platform's row.
- *The streak's day panel* (`fix(streak)`): stacked under the calendar (the card under 48rem: a phone, the Thor, and the
  Steam Deck, where `/racha` has two columns), `flex-1` gave the panel a basis of 0 that beat its `h-[24.25rem]`: it was 0 px
  tall and the picked day hung out of the card. `@3xl:flex-1` only. A bug from #131 at every stacked width, 390 included.
- *Touch areas* (`feat(ui)`): `tap-target` in `globals.css` (an unseen `::after` to 44 × 44 px under `any-pointer: coarse`) on
  `Button`, `IconButton`, `ToggleButton`, `Tabs`, `SegmentedControl`, the pin, the password eye, the category search's clear
  (now placed by its own box), the home's profile actions, the profile's Follow / Copy link, the footer, legal and public links,
  the sign-in's text links, the rankings' "how" link. The `short` variant (≤ 500 px tall) is defined here.
- *The bar and the home held sideways* (`feat(home)`): the header's links showed from `md` and ran 47 px past the edge at
  800 px: from `lg` now, the menu below it (checked at 1024 / 1100 / 1280 in es, de, ru: no overflow, the search shrinks to
  ~170 px at 1024). On `short` the app's bar and `LandingNav` scroll away (`short:relative`), the stats strip sticks at
  `top-0`, and below `lg` the home's profile folds to one line (#134's fold: `max-lg:short:flex` / `max-lg:short:hidden`,
  skeleton too), so on the Thor your games come right under the bar instead of after ~650 px of profile.
- *Phones unchanged* (`fix(ui)`): the visible touch sizes (sm tabs 44 px, the stats strip's tabs, the bar's icon spacing, the
  sign-in's link spacing) apply from `sm`; a phone keeps #134's sizes and only gets the unseen area.
**How it was seen** — No account and no database: a throwaway `/hh-lab` page (deleted, `proxy.ts` restored) drew the real home,
library, streak page and someone's profile with every `/api` call answered by Playwright from sample data, touch emulation on.
1280 × 800, 800 × 450, 760 × 360, 1080 × 1240, 390 and 2560, slanted dark and round light: no horizontal scroll anywhere
(the landing, sign-in, rankings, a comparison and /privacy too, signed out). Screenshots were handed to the coordinator.
**Decisions** — Touch areas are invisible rather than bigger controls, so the desktop and the look do not change; only where a
scrolling strip would clip the area does the control grow, from `sm`. `any-pointer` (not `pointer`): the Deck in desktop mode
has a trackpad as its main pointer and a touch screen too. The fold on `short` keeps #134's rule that it never shows on
someone else's page. Title links in the feed stay 21 px tall: the 64 px icon beside them goes to the same page.
**Open / watch out** — Not seen on the real devices. To try there: on the Thor (landscape) the home starts with the fold line and
your games, the bar scrolls away, the stats strip sticks at the top, the menu opens; pins, tabs and the bar's icons take a tap
at their edge; on the Deck the header shows its links with no overflow, the feed's rows are centred, `/racha` shows the day under
the calendar. The year map's 10–16 px days and the
streak calendar's 37–40 px days are under 44 px (a grid of days; their keyboard path is there); the tooltips that open on hover
(badges on Following, the cover's details) are information, not actions. The 1080 × 1240 secondary screen gets the tablet
layout (profile stacked first, not folded: it is not short). The owner's checkout and other worktrees were not touched.

---

## 2026-11-12 — The phone pass (`feat/134-phone`, #134)

**Did** — Board "MejMovil" (canvas page 2), cut from `origin/develop` with #129–#135 in. One commit per point:
- *Strips that scroll say so* (`feat(ui)`): `useScrollFade` (`src/hooks/`) and `ui/scrollFade.ts`: the edge a sideways strip is cut at
  fades out (a CSS mask, start, end or both), nothing while it fits. Built into `Tabs` (profile tabs, the stats rail as a strip on a phone,
  the library's platform tabs, every tab row), used by a group's status filters (now one line that scrolls, no more "Sin empezar 0" alone on
  a line), a game's achievement filters and the streak's year, which opens scrolled to today (`fromEnd`). Specimen "Scroll fade" in `/design`.
- *The version and the footer* (`fix(ui)`): `VersionBadge` (fixed bottom-right, over the content) is gone; the version is in `MainFooter`'s
  name line and at the end of `PublicFooter`. The footer's rows wrap (GitHub ran off the right edge). This change was written by another
  Claude session that worked in this worktree for a minute (20:18, stopped by the coordinator); kept as it was, it is the issue's point.
- *Phone fixes* (`fix(ui)`): `Tabs size="lg"` (the home's "Jugados recientemente / Juegos fijados") is 15 px on one line on a phone (Spanish 298 px, Russian 312 of the 319 px a 375 px screen leaves, in Barlow) and
  scrolls with the fade if a language does not fit (`text-xl`, free to wrap, from `sm`); its skeleton line is 30 px there (was 72 px for two
  lines). `FeedGameCard` puts the platform tag on its own line under the title on a phone (the title gets the width); `GameRowSkeleton` has
  that line too (phone only). The account's level row wraps, so the points take their own line (V4-03).
- *Figures by three* (`feat(ui)`): `FIGURES_BY_THREE` (home's activity row: three to a row on a phone, side by side from `sm`) and
  `FIGURES_BY_THREE_TO_LG` (a profile's six; `KPIS_ROW` is it) hide the mark in front of each row's first figure (`data-figure-mark`).
  `pointsStats.avgPerDay` is short in the nine languages ("Media 30 d", "Avg 30 d"; the line under it says "/day").
- *The profile folded* (`feat(home)`): `main-page-profile-fold/MainPageProfileFold` on your own home, phone only (`sm:hidden`): picture,
  name, level (`VaultLevelBadge compact`, its room while the points load or fill) and streak (the year's, `useStreakData`, the same the home
  reads; a grey tag until the whole year is in), and "Ver perfil" / "Ocultar perfil" (`mainPage.showProfile`, `hideProfile`, nine languages,
  `aria-expanded` + `aria-controls`). The side column is `max-sm:hidden` while folded, in both layouts (classic and cover). The home's
  skeleton draws the line (`MainPageProfileFoldSkeleton`) and hides the column below `sm`.
**Already done before** — the podium's level once on a phone (#118, `VaultLevelBadge compact="phone"`; the podium passes it); the library
list's platform as its logo on a phone (#129); the home's activity row is five figures since #128 (not six), so on a phone it is 3 + 2.
**Decisions** — Fold below `sm` only: between 640 and 1023 px the column still stacks first, as before (the issue says phone). The fold is
never on someone else's page (it shows your own account). The column's `min-height` with profile tabs only exists at `lg` and taller than
1000 px (`globals.css`), so folding never touches it, and `homeFit` does not remember a folded (0 px) height. The fold opens by state, not
stored: every visit starts folded. The year map starts at today rather than adding a second control. The footer keeps its "·" between links
(the guard allows it there: links, not facts). The short average label applies on every screen (one name per thing).
**Open / watch out** — Not seen signed in (no real account may be used). Look on a phone at 390 and 375 px: the fold line with a long name
(it truncates; the button keeps its width), the home's two view tabs in each language (German and Russian are the longest; they scroll with
the fade if they do not fit), a group with the four status filters, the streak's year opening on today, the account's points under the
level. Firefox for the mask. The cookie notice was not touched (the owner's call). Seen while measuring, not fixed here (texts, not phone):
`pinnedGames.title` is still English ("Pinned games") in German, Portuguese and Russian, and Russian `cards.recentlyPlayed` is "Недавно играл"
(a masculine verb, against the gender-neutral rule). Checked signed out at 375 px with `next dev`: the landing's footer ends with the version and
nothing fixed is left over the page.

## 2026-11-12 — The theme picker: a base, then an option under it, every theme kept (`feat/135-theme-picker`, #135)

**Did** — Boards "TemMain", "TemBasicos", "TemNombrados" and the `MiniTema` piece (canvas page 3), then the owner's table after seeing it, stacked on `feat/133-auth-public-pages` (not merged).
- `src/utils/themePicker.ts`: all 22 themes as a base (Dark, Tinted, Light, Special) and an option under it, the owner's table (`docs/design-system.md` → The theme picker):
  Dark: violet, red, green, blue, white; Tinted: violet, red, green, blue, Crimson, Midnight; Light: violet, red, green, blue, black, Sakura, Arctic;
  Special: Black Ops II, Snake Eater, Steam Retro, Venom. `pairOf`, `optionsOf`, `pickBase` (keeps the same option when the new base has it, else its first).
  Its test: every id from exactly one pair, every pair a theme, the table as given. `THEME_GROUPS` (types.ts) and its tests are gone. Ids, `users.theme`, the favicon and the theme values are untouched.
- `ui/ThemeScreen` (the MiniTema): the top bar with the logo (`LOGO_PATHS`) and a slanted level, the display-italic title, two game rows with their covers and bars, the filters
  and the slanted primary button, all under `data-theme` so it is drawn in that theme's tokens; it scales with its width (`@container`, sizes in em over `3.125cqw`).
  `on` adds a tick and "On". Specimen in `/design` (Foundations); `uiGuard.test.ts` refuses a `data-theme={…}` outside it. `ThemePreview`, `ThemeModalGroups`, `ThemeModalOption` deleted.
- The covers: `src/utils/themeGames.ts` gives each tribute its own games as Steam covers (`steamAssetUrl`, the art wall's CDN, no proxy): Black Ops II 202970 and Black Ops 42700,
  Snake Eater 2131650 (MGS3 Master Collection) and 2417610 (MGS Δ), Venom 2651280 (Marvel's Spider-Man 2) and 1817070 (Spider-Man Remastered), Steam Retro 70 (Half-Life) and 400 (Portal);
  every other theme shows two RA covers of the wall. Tested.
- `theme-modal/theme-modal-picker/ThemeModalPicker`: two `ChoiceCards`, the bases (4) and the options of the base on (up to 7, "Accent", or "Theme" under Special), each option the
  `ThemeScreen` of the theme it lands on; the base and option of the theme on are checked when it opens. Used by `ThemeModal` (`size="2xl"`; same rules: stays open, spreads from the card,
  `backdrop="dim"`, the status line, the inline save error) and by the welcome's style step, which now shows the groups' names (it hid every legend, right for its one-choice steps).
- `ChoiceCards`: `columns={7}`, seven in a row once the group itself is 64rem wide (`@container` on the fieldset), four below, three on a phone.
- Texts (nine languages): `userTheme.base`, `accent`, `base_*` (with `base_special`), `accent_*`, `on`; the five `group_*` keys are gone; the option row under Special reuses `userTheme.theme`.
**Decisions** — Each option is a small screen (the issue), so a card always shows what clicking it gives. The accent words follow the theme names already in each language
("Morado" in Spanish, as in "Oscuro · Morado"): one name per thing; the moved palettes keep their theme names. The picked card is caught with `onChangeCapture` in the picker,
so `ChoiceCards`' `onChange` keeps its one argument. Arrow keys in a group pick and save as they move (native radios).
**Tried and dropped the same day** — The 8 named themes as a third row, then as a "Special themes" column beside the basics in a 100rem `Modal size="3xl"`: a misunderstanding of the owner's
"Especiales", which is a fourth base. The `3xl` size, the column split and `ChoiceCards`' `disabled` (for Tinted × white, which is no longer a choice) were removed.
**Open** — Not seen signed in (the dialog needs a session). Looked at with a throwaway page (removed, `proxy.ts` restored): at 1920 × 1080 the dialog is 1240 × 549 px with no scroll, the
options' row 167 px tall on every base (it never moves); the welcome-width (760 px) picker has four per row; on a phone, 2 + 2 bases and three options per row (the sheet scrolls, and changing base changes its height there).
**Watch out** — A new theme must join `themePicker.ts` (a base and an option) or its test fails; `CLAUDE.md` and `docs/design-system.md` → The theme picker say so.

---

## 2026-11-12 — Sign-in, sign-up and the public pages (`feat/133-auth-public-pages`, #133)

**Did** — Boards "MejAcceso" and "MejPublicas" (canvas page 2), stacked on `feat/132-account-dialogs` (not merged). One commit per point:
- *The signature* (`feat(ui)`): `ui/BrandMark` (the logo and the name in the display italic). The logo is drawn from the favicon's own shapes
  (`LOGO_PATHS` / `LOGO_VIEWBOX` exported by `utils/themeIcon.ts`, which builds its SVG from them: same shapes, never a copy) in the accent, facets at the
  favicon's 1 / 0.65 / 0.4. `LandingNav` (the bar of every public page) uses it, and its "Sign in" is the library's secondary `Button` instead of a hand-made pill.
  Specimen in `/design`; `uiGuard.test.ts` refuses a second copy of the logo's path. The landing in code did **not** have the logo + italic name yet (only the canvas did),
  so this piece is the first: the landing's own rework should use it.
- *Sign-in and register* (`feat(auth)`): `AuthBrand` is `BrandMark lg`, the tagline and the platforms on one line (`Facts`, the mark between them, their logos kept);
  `AuthFormCard` is a plain card (no blur, no big shadow) and `AuthDesktopFormPanel` lost its glow; `AuthTitle` is the one title of the family (display italic, no rule
  under it; login, register, reset and the Steam finish step); `SteamSignInButton` is `buttonClass('secondary', 'lg')` with `SteamLogo` in `text-steam` (an `<a>` on purpose:
  `Button href` is a `Link` and this is a redirecting route handler) and the RA button is a `Button secondary`. On a phone `AuthPhoneFrame` puts a band of covers
  (`CoverBand`, extracted from the landing's first screen, which uses it now) above the name instead of the wall at 30 % behind the card.
- *Reset with a spent link* (`fix(auth)`): `/resetPassword` renders `AuthPage` with `form` (art wall and card); with no token or an `invalid-token` answer the form gives way to the notice and
  "Ask for a new link" (`passwordReset.askAgain`, nine languages), which opens `ForgotPasswordModal`. The token is now read on the server (a `token` prop), so the form has no `useSearchParams`/`Suspense`.
- *Back to where you were going* (`feat(auth)`): the proxy sends `/authPage?next=<path and query>`; the sign-in says `loginForm.needsAccount` ("That page does not exist or needs an account", nine languages) and pushes to it after signing in.
  `utils/safeNext.ts` is the only gate (own-site path; `//evil.com`, `https://evil.com`, `/evil.com`, `javascript:`, control characters, the sign-in/reset/API paths and anything over 512 characters go home), used by the proxy and the server page; tested with those inputs.
- *Comparisons and /track* (`feat(seo)`): `SeoPageClosing` (a rule, a line, a button; the landing keeps `LandingClosing`), `FaqList numbered={false}` on the SEO pages.
  `/track/achievements-with-friends` now says the showcase is public (up to five earned achievements, to signed-in users), achievements to get are private and nobody else sees who follows whom; `updated` 2026-11-12.
- *Legal pages* (`feat(legal)`): `LegalDocument` sits in `PublicShell` (bar and footer); "What we store" is four `parts` with an h3 each (Account, Profile and activity, Platforms, Security) in nine languages, text unchanged.
- *To try, its own commit* (`feat(auth): try bigger covers…`): from 2560 px the sign-in wall has 128 px covers, `gap-28` and the page's ground (`AuthCollagePanel wall`); windows keep their size. Revert that commit alone to drop it.
**Already done before** — the em dashes in the legal texts (CP-09's sweep: `copy.test.ts` finds none outside Russian; Russian keeps its punctuation dash with spaces); the primary button's corners staying inside the fields' column (`--button-inset`, #127);
`/track`'s two sentences were already mostly right after #118 (they said "only you see who follows you"); no Xbox on any of these pages (a test keeps it).
**Decisions** — `next` is carried by the credentials sign-in only: Steam's sign-in leaves the site and returns to `/authPage?steam=…`, so it still lands on the home page (carrying it would need a signed cookie; said in `docs/accounts.md`). The line above the form
is an `info` `Notice` (it is not an error) and shows on sign-in only. The 2560 px screen is the named breakpoint `uhd` (`--breakpoint-uhd` in `globals.css`): an arbitrary `min-[2560px]:` sorts before `xl:` and loses to it (measured: the covers stayed at 96 px).
**Open** — the landing's own pieces (the italic title, the cover band as a moving strip) belong to its issue; `LandingClosing` and the landing's numbered FAQ are untouched. The `steam-button` / `steam-slate` tokens are no longer used by the sign-in (still listed in the catalogue).
**Watch out** — Not seen signed in or in Firefox. Look at: the sign-in at 390 px (the band is 128 px tall and sparse: four columns of big tiles), 2560 px (covers clipped at the wall's right edge by the 40 px fade), the reset page with a real spent token (needs the mail), `/privacy` at 390 px, the title sizes in a long language (the reset title wraps in Spanish at `lg`).
In dev, Turbopack sometimes served a stale server render of a client component (a hydration mismatch that was not one): restart `next dev` before believing it.

---

## 2026-11-12 — The account page and the dialogs (`feat/132-account-dialogs`, #132)

**Did** — Boards "MejCuenta" and "MejDialogos" (canvas page 2), stacked on `feat/131-streak-calendar` (not merged). One commit per point:
- *Reds* (`feat(account)`): `UserPlatformCard`'s head is two lines now: logo and name, then "Connected" with a small ringed
  "Disconnect" with an unlink icon beside it (`aria-label` is the long "Disconnect Steam"), the same height connected or not so the figures line up in a
  row; the full-width red button is gone. The red is in the confirmation, `user-page/platform-unlink-dialog/PlatformUnlinkDialog`
  (`Modal tone="danger"`, title "Disconnect {name}?", a line, a quiet Cancel and the danger button; it stays up and blocked while the
  unlink runs and the card closes it with its toast). "Sign out" is `secondary`; "Delete account" stays where it is, in red.
  New texts `userData.disconnect`, `disconnectTitle`, `disconnectText` (nine languages, impersonal, no gender).
- *Texts* (`fix(account)`): Steam's "logros" and Xbox's "Logros" are one label, `userStats.achievements` (nine languages); the Hidden
  games row's value is the count ("Hidden games / 2", `toLocaleString(lang)`), `userPage.hiddenCount` is gone.
- *Cancel is quiet* (`feat(ui)`): beside a disabled Save a ringed Cancel was what stood out, so every dialog footer's Cancel is a
  `quiet` Button (the footer was already normal-size buttons on the right since #121; only the primary leans). `uiGuard.test.ts`
  refuses a `secondary` in a footer fragment; the catalogue's danger modal is the specimen; `CLAUDE.md` and `docs/design-system.md` say so.
- *Admin unlock* (`feat(admin)`): one title. `AdminPanelModal`'s head is "Unlock the admin panel" with the lock while the door is
  shut and "Admin panel" with the shield once open; `AdminUnlock` lost its tile and its own h3 (a left-aligned line, the fields and a
  normal-size "Unlock" at the right). The recovery codes step keeps its own line "Save your recovery codes" and a normal button.
- *Language list* (`feat(ui)`): names only; `LANGUAGES` lost its `flag` field. *Hidden games* (`feat(ui)`): each row has a small
  quiet "Show" button (`userPage.showAgain`, named "Show {game}"); `userPage.showGame` is gone.
- *Layout sample* (`feat(ui)`): `LayoutModalPreviewSampleProfile` reads `useAuthSession` and `useVaultMe`: the person's name, an
  `Avatar`, `VaultLevelBadge compact`, their Vault Points and the real `ProgressBar` with "N to level M" (a skeleton for the badge
  and `loading` on the points while they load). The welcome's style step shows the same card. The streak figure stays a fixed 12.
- *After the owner saw it at 2560 px* (same day): "Disconnect" went from quiet to `secondary` small with an icon (still no red; the
  head row keeps one height). Account dialogs were too narrow at the default `sm` (27.5rem): `md` for change password, edit profile,
  gender, avatar, RA connect, delete account, disconnect, the admin unlock door and the admin create / edit forms; `lg` for hidden games
  and the favourite-game picker; language, location, theme (`xl`), layout (`2xl`) and the open admin panel (`xl`) already had their own.
  `Modal`'s default is unchanged. The admin dialog no longer flashes "Admin panel" before "Unlock the admin panel": until the panel
  reports its mode the head is a title skeleton over an empty icon tile and the body is `AdminUnlockSkeleton` (the unlock step's boxes,
  `md`), so only the words arrive.
**Already done before** — "Theme: —" / "Language: —" for a screen reader (the `ProfileField` test says so); the Venom switch knob
(`bg-bg-main` when on); "Maestrías" (`userStats.masteries`); Xbox "Cuenta Silver" (`xbox.tier` is "Account", the value "Silver"; #128);
the one head for every dialog with the ✕ (#121: every dialog is a `Modal`, only the search has its own way out); the delete-account
dialog is `tone="danger"` with its hint; normal-size right-aligned footers; "ID 3" untouched on purpose.
**Decisions** — The audit said "Disconnect already confirms": it did not (the button unlinked at once), so the confirmation is new
(only the flow's order changed; no route, no stored data). The language flags go entirely rather than grey: a flag is a country, and
Windows draws it as two letters. The unlock dialog's "Unlock" is a normal button, not a full-width slab. Cancel is `quiet` in all
dialogs, not only the two named on the board, so none can outshine a disabled primary.
**Watch out** — Not seen in a browser (it needs a session). Look at: the platform cards' new second head line at 1280 px (four
cards) and 390 px; the Disconnect dialog on each platform; the unlock dialog switching its head when it reports `locked` (it opens as
"Admin panel" for a moment while the panel asks the server); the layout sample's profile column at its narrowest (the level word);
the welcome's style step now reads `/api/rankings/me` (database only) for that card. The country on the account page and the
profile still use emoji flags (Windows shows letters); the board only named the language list.

---

## 2026-11-12 — The streak page: the calendar back, best streaks by tier (`feat/131-streak-calendar`, #131)

**Did** — Boards "MejRacha" and "MejRacha5" (canvas page 2), stacked on `feat/130-profiles-rankings-groups` (not merged):
- *The calendar is back* in "The streak, day by day" (`streak-calendar/StreakCalendar`, `streak-calendar-day/StreakCalendarDay`),
  from the one `d56b7fee` removed (2026-10-24), wider: columns of at most 56 px (`CALENDAR_COLUMNS`, they shrink to fit a phone),
  the week from Monday, each day shaded in the accent by its count against the streak's busiest day (as the year below it),
  the month named on the streak's first day and on each 1st, a "Less … More" legend (`T.cards.heatLess/heatMore`), `.enter-cards`
  on the grid. The picked day is ringed (`ring-2` with an offset) and bolder, `aria-pressed`; today has `aria-current="date"`;
  each day's `aria-label` is its full date and count. Keyboard: one tab stop (roving `tabIndex`), the arrows move a day or a week,
  Home / End to the ends, focus follows. Beside it when the card is at least 48rem wide (`@container`, `@3xl:`), stacked
  otherwise: the picked day (`StreakDayRow`, now a panel: the day in big, the count, "today", the games, a game finished that
  day) and its achievements listed (`streak-day-achievements/StreakDayAchievements`: `ListRow` per unlock, badge ringed when
  hardcore, opening the game; past six, "and 3 more" opens `DayAchievementsModal`; `T.streak.dayMore`, nine languages). Its
  skeleton is `streak-calendar-skeleton/StreakCalendarSkeleton` (weekday row, 56 days, the legend, the panel), drawn by
  `StreakPageSkeleton`. Deleted: `StreakDayStrip`, `stripCap`, `T.streak.stripHint` (the sentence that explained the bars) and
  the strip's place in the guard's lean allow-list.
- *Best streaks* (`StreakChart`): grey (`streakTier(0)`) until one is picked; the picked one takes its own tier (bar and place).
  `CLAUDE.md` and `docs/design-system.md` say so; the "streaks in the accent" line was already gone since #124.
- *The last achievement's tile* ("ÚLTIMO LOGRO · 1 · día" read as "the last achievement: 1 day"): first tried as "Último logro /
  hace **1** día" (Intl's relative time cut around the number); the owner found it broke the pattern of the other three tiles,
  so it reads like them: "Desde el último logro" (en "Since your last achievement", nine languages) / **1** / "día" (`plural`),
  and "Hoy / sigue viva" on the day itself. No new helper left behind.
- *Turned on its side* after the owner saw a 65-day streak at 2560 px (10 rows, ~650 px tall, empty room on the right): weeks
  are columns and weekdays rows (initials on the left, the month over the week it starts in), always seven rows; columns
  `minmax(1.75rem, 3.5rem)` in a `w-fit` grid, so the calendar is as wide as its weeks, shrinks to 28 px days, then scrolls
  inside itself (the picked week kept in view, never the page); the day panel takes the rest (`@3xl:min-w-72`). Left/right
  move a week, up/down a day. The skeleton draws the same grid at ten weeks.
- *A fixed window of weeks* after the owner found the days too big: 13 weeks of 40 px days from 640 px wide, 7 of 32 px below
  (`useMediaQuery`), the number in `text-xs`. No sideways scroll: `streak-calendar-nav/StreakCalendarNav` over the grid ("8 Sept –
  11 Nov", `IconButton`s labelled `T.streak.prevWeeks/nextWeeks`, nine languages, off at the streak's ends) pages a long streak;
  the window opens on the streak's last week (keyed by streak, so picking another starts there), and the keyboard leaving it moves
  it. A short streak still shows the whole window, the days before it dimmed `aria-hidden` spans; the skeleton is the same window.
  New `addDays` in `utils/dates.ts`.
- *Cards fill their row* (the owner's rule, 2026-11-12, now in `CLAUDE.md` and `docs/design-system.md`): the best streaks show
  as many rows as the card holds (`useFitCount`, new in `src/hooks/`, measures the list's box; at least six alone, about seven
  beside the 2560 px calendar, more where the calendar card stacks its panel and grows); the bar of the streak being shown is in
  its tier, the rest grey (`selectedStreak={shownStreak}`, the owner, 2026-11-12). The day panel lists five achievements (four
  with a finished game) and "See more" (`T.streak.dayMore`) in its head opens the day; the games on one truncated line with
  the whole list in `title`. The hand-made "·" left for `Facts`: the calendar card's aside, the panel's "today", the hero's
  kicker and the best streaks' head (`T.streak.bestSub` split into `bestCount` and `bestAvg`, nine languages). The bottom row
  ("Tu año", "Cuándo juegas") was left as it is: about the same height at 2560 px by the numbers (not measured); at
  1280–1535 px the year's days hit their 10 px minimum and its card may end ~50 px of blank under the grid: look there.
- *The day panel never sets the height* (a day with a finished game made the card and the row jump): its content is
  `absolute inset-0` in a box that takes the calendar's height beside it and a fixed 388 px stacked (`h-[24.25rem]`: its head
  and five rows), and the achievements are as many whole rows as fit under the head and the finished game (`useFitCount`). One
  finished game drawn at most; more of them, and the rest of the achievements, are in "See more" (the modal lists them all).
  The skeleton's calendar card now has the real padding (`sm:p-[1.375rem]`), head line (25.5 px) and the panel's box; the
  legend is `h-4` in both.
**Already done before** — what the issue says #127 brings: "Cuándo juegas" is `DataBar` upright (only its stale comment said
"slanted"; fixed) and the labels are in sentence case (`kickerClass`). The year and hidden consoles are untouched: the calendar
draws `selectedStreak.achievements`, which come from `useActivityHeatmapYear` (filtered by `useConsoleVisibility`, its
`isLoading` covering every platform and the libraries), so the streak still lands whole.
**Decisions** — The days are shaded in the accent, not the canvas's white: the board was drawn on the Dark theme, and the year
heatmap under it (same data) is in the accent. Nothing is coloured on the best streaks at first (the page starts with
`picked` null and shows the live or best streak day by day): "grey until picked", as the owner put it (changed later the same day: the shown one is coloured). A long streak grows the
calendar down (eight weeks are about 560 px tall); no inner scroll.
**Watch out** — Not seen in a browser (it needs a session): check at 2560 px (calendar and panel side by side), at 1280–1535 px
(the two cards side by side, so the calendar card is narrow and stacks), 390 px (days about 43 px), both designs, Firefox,
and a light theme (the number turns `text-bg-main` on tints over 0.6). The skeleton holds eight weeks; a shorter streak's
card lands a little shorter.

---

## 2026-11-12 — Following, rankings, the guide and groups, part 2 of #130 (`feat/130-profiles-rankings-groups`)

**Did** — Boards "MejSiguiendo", "MejRankings" and "MejGrupos" (canvas page 2), after part 1 on the same branch (stacked on
`feat/129-library-game-allgames`, not merged). One commit per area:
- *Following* (`feat(following)`): the Followers tab's hero counts and names **your followers** ("Followers", their online count;
  `FollowingHero` takes a `label`), not the people you follow. New library piece `ui/GhostIcon` (112 px, `text-accent/10`, `right-6 top-6`,
  hidden on a phone) for the people on Following's hero, the cup on its rankings card and the cup on the guide: whole inside the card,
  never cut. The last game says "Last played · 6 months ago" (`relativeTime(…, lang, 'long')`: new third argument, the short style stays
  elsewhere; "6 m" could be minutes); sentence case was already there since #127. A card with nothing to show says one sentence for
  every case, "No recent achievements to show" (`following.noRecentUnlocks`, nine languages): it fits "none earned" and "not read"
  (only the newest `DETAIL_LIMIT` follows are read) without claiming either. "0 public groups" is not drawn: the footer line and its
  rule appear only when there are some.
- *Rankings* (`feat(rankings)`): "Your level" shows the number in the ring and only the tier (`VaultLevelBadge tierOnly`, which was
  already there) and "Global #19" beside it. `VaultWeeksChart` is titled (`rankings.weeksTitle` = "Points per week", visible `Kicker`) and
  has the Monday's day under each bar, with the month where it changes (`formatDay` with `{ day }` / `{ month }`). A shared place is
  marked: the route sets `RankRow.tied` (listed people holding the same rank, per view), `RankingsPageRank` draws "3=" with a "tied" for
  a screen reader (`rankings.tied`) on the podium, table and list. A streak of 0 is `font-medium` grey (it was grey already; now
  also light). The guide: no "01" numbers on parts (`RankingsGuideBlock` keeps `index` only for the heading id) nor on its FAQ
  (`FaqList numbered`, default true: the landing and the SEO pages keep theirs), the rules a `list-disc` list, no "Beta" tag in its title
  and no `betaNote` box (key removed in nine languages): the question stays. `LandingNav` / `PublicShell` take `wide`, which the signed-out
  `/rankings` passes: the bar is as wide as the content.
- *Groups* (`feat(groups)`): `DropSlot` is a dashed border only (the diagonal stripes are gone; both "Nuevo grupo" and "Añadir
  juegos" stay). New `group-facts/GroupFacts`: one line "4 games / 4 in progress / 141/176 achievements / 12 d ago" with the platform
  logos beside the games (`Facts`, never a hand-made "·"), on the album card and the shelf row; the completed count left the card
  (the percentage and the ring say it). Inside a group the three coloured counts under the banner are gone (`GroupDetailHero` lost its
  `states` prop): the toolbar's tabs already carry the same numbers and filter by them.
**Already done before** — Xbox on `/rankings/how` (#118, V3-15: its test stays); "Último jugado" in sentence case (#127); the podium's
steps at one angle and the two title styles of a Following card (brought by #127); "0 d" grey (the colour was there, the weight is new).
**Left out on purpose** — the mobile bug of the podium's places 2 and 3 saying the level twice (on the canvas list, not in the issue):
`VaultLevelBadge compact="phone"` is built to say it once, so it needs a look on a phone first. `GroupCard` (public profile's groups) keeps
its own foot: it was not on the board. The empty "Jugados recientemente" and "Sin grupos públicos" keep their room.
**Decisions** — Ties come from the server, not from the loaded page, so a tie across the "show more" boundary or between the podium and
the table is still marked. The "no recent" sentence is neutral on purpose: a card beyond `DETAIL_LIMIT` has no data, and "nothing earned"
would be false for an active player. The week labels are day numbers plus a month at the change, never "5/10" (a numeric date is refused).
**Watch out** — Not seen in a browser (it needs a session): check at 2560 and 390 px, both designs, Firefox. Likely spots: the ghost icon
behind the teaser's "See all", the weeks chart's labels at 12 bars in the 340 px column, the album card's height (the foot is a line of
text at the old tag's 22 px height, `leading-[1.375rem]`, so the skeleton's 268 px should still hold; a very long line wraps), the signed-out
bar at 390 px. `RankRow.tied` is optional in the type; the route always sets it. A test that pins "12 d ago" must use `days ago` in English
(`Intl` short style keeps "days").

---

## 2026-11-12 — Public profile, its signed-out card and the one date format, part 1 of #130 (`feat/130-profiles-rankings-groups`)

**Did** — Boards "MejPerfil", "MejPerfil9" and the teaser points of "MejPublicas" (canvas page 2), stacked on `feat/129-library-game-allgames`
(not merged yet). One commit per point:
- *One date format, everywhere* (`b30601bc` + `feat(ui): the one date format on the dates still drawn…`): "23 oct", the year only when it
  is not this one (`dateFormat`), as the default of `formatDate` / `formatDay` / `DateText`. Swept the site: the best day / week / month on
  the activity tab showed raw keys ("2024-01-10", "2024-01"; now the one format, the month "January 2024"), the streak hero spelled its
  months out, RA's achievement modal and the unlock tooltip (`formatUnlock`) wrote date + time by hand: new `formatDateTime`. The guard
  also refuses a day, month or year given to `toLocaleString` / `Intl.DateTimeFormat` outside `utils/dates.ts` (admin exempt; the
  two-day range of `MainPageMonthCompare` allowed). `CLAUDE.md` (Shared helpers) and `docs/design-system.md` say so.
- *Profile:* the side "recent achievements" leave the platform card on someone's page (RA's and the shell's; Steam is not asked for
  them there, `useSteamRecentAchievements(null)`); "Steam level 30" (`steam.level` in nine languages); "Last 5 completed games" without the
  medal numbers, covers in a row from the left, "Hardcore" / "Platinum" (`LatestPerfect.platinum`, PSN) / "100%" (`cards.perfectWord`) in
  words and the counts in words, skeleton to match; one `SectionHead` per section (recently played, latest achievements, by platform,
  completed games, showcase, preferences, public groups), no cup; "at 100%" green only above 0; the six figures as one row of bare
  `Figure`s with the mark (new `muted` tone for a 0, the streak in its tier colour), in a grid (3 × 2 on phones, 6 from lg) shared with
  `PublicUserKpisSkeleton`, which the route skeleton draws too.
- *Signed-out card (`ProfileTeaser`):* "See the rankings" is the library's secondary `Button`; the points in the display italic;
  `VaultPlatformSplit legend` names each platform under the bar (no new data, Xbox is never in `profileTeaser`'s split); the two tiles
  `rounded-tile` (V5-17).
**Already done before** — "Create an account" opens sign-up on the card and the signed-out rankings (#118, `REGISTER_HREF`); the
Vault level in the hero (`VaultLevelBadge`); what B brings (#127). "Jugados recientemente" empty and "Sin grupos públicos" keep their room.
**Left out on purpose** — dates that are not "the date of something" keep their options through `formatDate` / `formatDay`: chart axes and
month labels, a day with its weekday (the journal, the streak rows, day / week / period modal titles, the heatmap tooltip), relative times
("6 months ago"), the legal pages' "Last updated" (a sentence in `T`). The admin panel is exempt.
**Open — the rest of #130** (to build on top of this branch): *Following* (the Followers tab's head counting the other tab; the ghost icons
whole in their card, one size and opacity, aligned with the title, Rankings' cup too; "Último jugado · hace 6 meses" in sentence case;
"0 grupos públicos" only when there are some; one sentence for a card with no recent achievements). *Rankings and "Cómo funcionan"*
(Xbox on `/rankings/how` was done in #118): the level once (ring + "Veterano" + "Global #19"), "Points per week" with the week under each
bar, a tie marked ("3="), "0 d" streaks in grey, no "01" numbers nor coloured stripes on the guide, "Beta" said once (the question; the
tag on /rankings stays), the signed-out top bar as wide as the content. *Groups*: dashed border only on the add cards, one footer line
"4 juegos · 4 en curso · 141/176 logros · hace 12 d" with the logos, no coloured counts above the tabs inside a group.
**Watch out** — Not seen in a browser (a profile needs a session): check at 2560 and 390 px, both designs, Firefox: the figures' row
(on a phone the fourth figure starts row 2 with the mark in front of it), the route skeleton's hero height (`min-h-[551px]
sm:min-h-[322px]`, estimated from the old boxes, not measured), the shelf's tiles, the teaser's legend. A test that pins a date of the
current year must fix the clock (`jest.useFakeTimers({ now })`) or use a past year.

---

## 2026-11-11 — Library, game pages and `/allGames` from the canvas (`feat/129-library-game-allgames`, #129)

**Did** — Page 2 of the antislop canvas v2, boards "MejBiblioteca", "MejBibliotecaVistas", "MejJuego", "MejJuego8", "MejTodos" and
"MejTodosRework", one commit per block (cut from `origin/develop` at `5066eaac`):
- *One date format, a library piece:* `ui/DateText` (a `<time>`, "22 oct 2026") and `DATE_FORMAT` as `formatDate`'s default (day
  numeric, was `2-digit`); the guard refuses `formatDate(…, lang, {})` (numeric "13/10/2026"); specimen in `/design`. Used by the
  library's "latest unlocked", the cards' "Finished · / Last played ·" line, the chart's period window and the game table. #130 extends it.
- *RA game that does not exist:* `getGameProgression` answered 503 when RA sent a 200 with no game in it (the cache validator threw
  `RA_VALIDATION_FAILED`, which `raUnavailable` turned into a 503 the client retried); it is a 404 `not-found` now, so the page shows
  "Game not found" like the other platforms. #118 had only fixed RA's own 404/422.
- *Game table:* the pin is the last cell on all four (`pinInTitle` removed from the shell, the row, the desktop table and RA's adapter);
  the "Earned" column shows the date in the one format (RA's mode, Hardcore/Softcore, under it in its colour) instead of a ✓, and the
  date line under the name is gone, so rows are two lines. A dateless earned one keeps the ✓; each says "Earned" to a screen reader.
- *Game header:* RA has hide beside pin, like the other three. Store screenshots have no "Screenshot 1/2" caption (`GameHeroShot` has
  `alt` always and `caption` only when it says more than a number; RA's "Title screen" / "In game" stay). The subset thumbnails get
  `aria-current` on the one shown.
- *Library detail:* "To beat the game 30 / 30" is "Story achievements: 30 of 30", and "Game beaten" (es "Te has pasado el juego") once
  all are earned (`libraryDetail.storyOf`, `storyDone`); the chart's title keeps one line and the Weekly/Monthly switch wraps under it
  when the panel is narrow; "Beaten HC" is "Beaten in hardcore" (`statusGameItem.beatenHardcore`, `gameStatus.beatenHC`). The game
  page's status chip (`gameStatus.*`) was English in seven languages: translated.
- *Views:* the folded sections' previews name the console (PS4, "Xbox Series · PC") or nothing (Steam), never the section's platform;
  inside the Steam section the full card drops its "Steam" chip (`inSection`); icon-only segmented options (the card size) say their
  name on hover (`title`); a shelf's wide art that would be stretched past twice its size (`sharpEnough`, shared with the home's
  `heroArtFits`) gives way to the blurred icon; the opened game shows its whole badge grid on all four (the 60 cap was the same rule
  everywhere, only Xbox's 93 crossed it); on phones a list row's platform tag is the logo (the name stays for a screen reader).
- *One toolbar:* the page is `library-page/LibraryPage` (the route only passes its status), every view puts `LibraryToolbar` under
  the title: search, filters, then order, size, "by platform / all together" and the views. The count under the title shows only
  when the platform tabs and the "All" quick filter do not say it. Steam/PSN/Xbox-only accounts get the title in the cards view too
  (it had none); with no account at all the page says to connect one instead of being blank. `StatusPageSkeleton` follows.
- *`/allGames`:* the library page with `category="all"`: "All games" in the header's Library menu (desktop and phone), every status
  of every platform (Xbox only for admins, through the same hook), the statuses as its quick filters, shelves "continue" then one per
  status, cards always together, a game opening as its own status. Deleted: `AllGamesSection`, `AllGamesSkeleton`, `NoMainHeader`
  and their tests (`useAllGamesGlobal` stays: the home uses it).
- *To try, its own commit (`feat(ui): try a 1760 px column…`):* the four game pages, the friend's game view and the game skeleton
  in a column of at most 1760 px (`GAME_COLUMN`), centred; the backdrop stays full width.
**Already done before, not touched** — "60" beside the heatmap reads "60 achievements" (#128, `MainPageHeatmap` is shared); the
half-slanted toolbar and the uppercase labels in the detail and the table head (#127); the subset thumbnails already had their name as
a native tooltip (`title`) and `alt`; the RA phone card keeps its own date line with the time.
**Decisions** — "Story achievements" over "Logros de la historia: 30 de 30" as a sentence, to fit the figure tiles. The badge grid
cap: no cap in the opened game on any platform (the owner saw a cut only on Xbox; the group cards keep theirs). Steam has no console,
so its previews show no line under the title. On "all" the cards view has no "by platform" switch (a game's status is what the page
sorts by); the platform tabs serve the shelves and the list.
**Open** — Not seen in a browser (needs a signed-in account): check at 2560 and 390 px, both designs, Firefox: the toolbar in the
three views, `/allGames` (shelves, list with the status filters, cards), the game table's earned column and last-cell pin, RA's hide,
the shelf art fallback (Pokémon Colosseum) and the 1760 px column (revert `feat(ui): try a 1760 px column…` if it does not convince;
the revert will touch `src/lib/version.ts`, keep the higher version). Not done: MejBiblioteca 8 (the RA tag on phones) is in this
branch as the logo, but #134 owns the phone pass.
**Watch out** — `LibraryEntry.status` is required; a test fixture building entries by hand may need it. `QuickFilter` now includes
the statuses: `countQuick` returns every key. `formatDate`'s default changed from "03 Oct 2026" to "Oct 3, 2026" (tests pinning the
old one were updated).

---

## 2026-11-11 — Owner calls after the antislop round (`feat/153-owner-calls`, #153)

**Did** — Five decisions the owner took after reviewing #122, #125 and #128, one commit each:
- *Rank names* (`rankings.tiers` in the nine languages; ids and thresholds untouched): Padawan, Aspirante, Cazatrofeos,
  Especialista, Eco oscuro, Élite, Maestría, Leyenda. Padawan is the same in all nine; Eco oscuro takes the game's name
  (Dark Eco); the rest are gender-neutral (epicene words, compounds or abstract nouns). The guide reads `T.rankings.tiers`,
  so it follows; `copy.test.ts` still refuses the old gendered nouns and now pins the Spanish list, Padawan everywhere and
  no two tiers alike. `docs/i18n.md` updated. Cooper and Dark Soul were proposed first and rejected by the owner.
- *RA's phone card:* "HC: 12,345" (`T.achievement.hardcoreShort`, `toLocaleString(lang)`) through the hardcore column's
  `card`, and "by Author" under the data line through a new optional `cardNote` slot on `AchievementTable` / its card
  (the desktop row has none; no other platform passes it).
- *Rarity order:* `sortEntries` puts an unknown rarity last in both directions (it was first when descending).
- *Link cache:* linking RA (user route and admin) clears the user's cache; Steam, PSN and Xbox links (admin; the user
  routes never did) no longer do. Unlinks still clear it. `platformLinks.contract.test.ts` and `docs/accounts.md` follow.
- *Admin Steam unlink mails the account* (`sendSteamLinkNotice`, after the answer, address read back by `unlinkPlatform`).
**Watch out** — `/privacy` and `/terms` do not describe the link notices, so they were not changed. The Eco oscuro names in
German, French, Italian, Polish, Portuguese and Russian were not checked against official localisations: confirm them.

---

## 2026-11-11 — The streak lands whole (`fix/streak-lands-whole`, from `feat/128-home-improvements`)

**Did** — The owner saw the streak show one number on opening the home and another a few seconds later (local, 2026-11-11).
Four places drew a streak before it was whole:
- *The header (every load):* `useStreakSummary` returned `summary?.active?.days ?? 0`, so `StreakBadge` drew "0 d" until
  `/api/me/streak` answered (seconds: the server reads a year of every platform), then the real number. `streak` is now `null`
  until the first answer; the badge draws `StreakTag loading` (new prop: the tag's room in skeleton grey, nothing to read, in the
  catalogue) and the search modal leaves the figure out meanwhile. A failed read is still 0, with `error`.
- *The cover's streak card:* `if (isLoading && !activeStreak)` painted the first platform's streak as soon as it made one,
  then grew as the others landed. Now the skeleton while `isLoading`.
- *Unticked PSN/Xbox consoles:* `useConsoleVisibility` needs that platform's library to know which games are on the console,
  and the year's `isLoading` did not wait for it, so the home counted the hidden console's days until the library landed. It
  now returns `isLoading` and `useActivityHeatmapYear` (the hook) adds it. No new request: the library was already asked for.
- *Before anything is asked:* `ActivityHeatmapYearContext`'s `isLoading` only covered `!wanted` for RA accounts, so a
  Steam/PSN/Xbox-only account had a first render with `isLoading` false and no unlocks (a 0). `!wanted` now counts for all.
**Checked, not the cause** — Steam's year is one answer (`loadSteamYear`, one cache, one route); the two-step load is Steam's
library, not its year. While the session loads the home holds its skeleton (`MainPage`), and the provider reads the same session.
**Header and home** — counted from the same loaders, caches and rules (`lib/meStreak.ts` vs the year in the browser), so whole they
agree. They disagreed while one was partial: the header's 0 beside the home's skeleton, the cover's first platform, the hidden
console's days. What can still differ: reads at different times across a server cache refresh (RA 15 min, Steam 30); the header reads
once and again only when accounts, language, unticked consoles or hidden games change, the home's year when first opened in the tab.
**Tests** — `useStreakData.landsWhole.test.tsx` (real provider and filter; RA, Steam, PSN's year, then the PSN library land in that
order; every streak drawn must be the final one; fails on the old code with a 3 before the 2, and a 0 first for a Steam-only account),
plus `useStreakSummary`, `MainHeader`, `StreakTag`, `useConsoleVisibility`, `useActivityHeatmapYear` and the cover's card.
**Open** — Not seen in a browser (needs a signed-in account). Steam's year still paints from `lastAnswers` when coming back to the home
in the same tab and is read again behind it (#101's rule); a newer answer can move the number then.

---

## 2026-11-11 — The home's improvements from the canvas (`feat/128-home-improvements`, #128)

**Did** — Page 2 of the antislop canvas v2, boards "MejHome", "MejPortada" and "MejPlataformas", one commit per block (cut from
`refactor/125-platform-shells-6`):
- *RetroRatio (V1-01):* RA's card says "RetroRatio 2,85" (`decimal(n, lang, 2)`, `utils/raRatio.ts` `retroRatio`); the key is
  `profileStats.retroRatio` (was `hardcoreRatio`, "Ratio hardcore 285 %"). The avatar's ring no longer reads that number as a percentage
  (≥ 80 → gold, so nearly everyone): `raPlayRing` is the hardcore colour when hardcore points beat softcore, the softcore colour when not,
  neutral with none. RA's global rank moved from the activity row to the card's line ("Member since 2023 / Global rank #16,535", `Facts`).
- *One activity row (V1 "Esta semana" + MejPlataformas 1):* `MainPagePeriodStats` counts every platform's unlocks in both layouts, whichever
  profile tab is open: today, this week, the last 30 days (`pointsStats.last30Days`, was the calendar month), the average and the streak
  (left out on the cover, which has its own card: `streak={null}`). The unit under each figure follows plural rules (`plurals.achievementsWord`,
  nine languages: no more "1 logros" / "1 trofeos"). The four adapters (`MainPagePointsStats`, `MainPageSteamStats`, `-Psn-`, `-Xbox-`) and
  their contract suite are gone; `MainPagePeriodStats.test.tsx` replaces them.
- *Texts:* the heatmap's total says "2133 achievements"; RA's rich presence is its own line under the game, two lines at most
  (`MainPageProfileNowPlaying` `note`), the kicker just "Playing now"; `plurals.todaySome` says the noun ("Hoy llevas 2 logros."); Xbox's
  `xbox.tier` reads "Account" ("Cuenta Silver"); Steam's "Offline" is not shown on your own card (someone else's still says it).
- *The week's chart:* recharts draws the dots in a z-index layer outside the clip that wipes the line in, so they stood alone for 1.5 s.
  `AchievementsLinePlot` draws in 0.6 s, linear, and each dot fades in as the line reaches it (`drawTiming.ts`).
- *The cover:* one line of facts under the title (`Facts`: console / "33 of 51 trophies" / when), the chip and the "33 / 51" beside the bar gone,
  the kicker without the time; the level card says the level once (the ring) with `VaultLevelBadge tierOnly` beside it; "+672 VP" in the text
  colour; a day initial under each of the week's bars (`formatDay(…, { weekday: 'narrow' })`), its skeleton taller by that row.
- *The 99 % ring (V1, MejPortada 1):* the header's level is a grey slot of the badge's size while the points are read, the progress only for a
  screen reader. Why it never resolved: a platform that cannot move (busy PSN or Steam budget, a read that throws and stays `reading` with
  total 0) keeps `complete` false, so `fillProgress` capped at 99 and the page asked 30 passes for nothing, and a failed POST left "calculating"
  on screen. `useVaultFill` now stops (`stopped`) after a failed request, after the passes run out, or when a pass reads no more games than the
  last; `VaultFillProvider` then reports `active: false`, so the header shows the level it has.
**Already done, not touched** — "/" opens an empty search (#118); the heatmap's months in the site's language, one casing (#122, `formatDay`
with `lang`); the streak in its tier colour on every tab (#125 family 3; now one row anyway); "what B brings" (#127: one `Tabs`, sentence-case
card titles and kickers, level / streak / user one family in the header).
**Decisions** — The row counts everything, so the platforms' own totals (Steam level, PSN level and platinum, Xbox gamerscore and achievements,
Steam's two weeks of play) leave the home's row; all but Steam's two weeks and RA's rank were already on the profile cards; the rank went to
RA's card, the two weeks are dropped (ask the owner if they want them on Steam's card). The ring rule is the default the owner was offered (the
canvas draws nothing for it): **owner to confirm**. Not touched (owner): cards inside cards, the cover's order, the heatmap's entrance, the
coloured "finished" figure.
**Open** — Not looked at in a browser: the home is chosen on the server from the session, so it cannot be shown without a signed-in account (and
the session is rebuilt from the database); a signed-out dev server only shows the landing. Check on the preview at 2560 and 390 px, both designs,
Firefox: the cover's facts line and the week's initials, the dots arriving with the line, the header's grey slot, RA's card line with the rank.
The server still records a thrown platform as `reading` with total 0 (`refreshScoreNow`); the client stops now, but the next visit tries again:
making it `error` would toast a failure each pass, left as is. `T.rankings.fillShort` is still used by the account page and the rankings.
**Watch out** — `MainPagePeriodStats` takes `streak: number | null`; the `PointsStats` and per-platform rows no longer exist. The guard's
"no label in capitals" rule matches the word "uppercase" in a comment.

---

## 2026-11-10 — One shell for the game page achievement table, and the pattern for the other families (`refactor/125-platform-shells`, #125)

**Did** — The first family of #125 (antislop D1-01, X1, §3.3), one commit per step, and the pattern written down:
- *The eye:* `reveal-secret-button/RevealSecretButton` (labels passed in) replaces `PsnRevealTrophyButton` and `XboxRevealAchievementButton`
  in the table and in both badge grids.
- *The shell:* `achievement-table/AchievementTable.tsx` (toolbar, notice, scopes, empty and "nothing" states, fold, detail window),
  `-row`, `-card`, `-desktop` (head + rows), `-detail` (the shared `AchievementDetailModal`, lazy, or the platform's own), `tableColumns.tsx`
  (rarity and earned for everyone), `sortable-header/SortableHeader.tsx` (moved from `game-info-table/`). State in `hooks/useAchievementTable.ts`
  (filter, DLC scope, search, order, fold, pins leading, deep link with its reset, scroll and 2.5 s light); pure rules in `utils/achievementTable.ts`
  (`sortEntries`, `earnedRing`, `anchorOf`); the adapter's contract in `types/achievementTable.ts`.
- *The adapters,* at their old paths so the pages did not change: `GameInfoTable` (RA, 92 lines), `SteamGameInfoTable` (61),
  `PsnGameInfoTable` (85), `XboxGameInfoTable` (68). Deleted: the three platforms' row and card, RA's `game-info-achivement/` (row and
  card), `SteamSortableHeader`, the two reveal buttons, and their tests.
- *One shape:* the rows are `CompareAchievement` (`utils/gameCompare.ts`), with a new optional `secret`; each platform has a per-item
  mapper (`raCompareItem(players)`, `steamCompareItem`, `psnCompareItem`, `xboxCompareItem`) and the `*CompareList` functions map with them.
  `badgeClass(ring)` (`ui/dataTable.ts`) takes the ring colour (`earnedRing(row)`: grade, hardcore/softcore, accent).
- *Tests:* `AchievementTable.contract.test.tsx`, 73 tests, `describe.each` over the four adapters built from one neutral spec (order,
  filters and counts, words for earned/locked, the columns' order and `aria-sort`, search, fold, phone cards, detail window, pins and
  leading, secrets, reveal, deep links, the notice line); each adapter's test keeps only its own (PSN DLC tabs and grade, Xbox gamerscore,
  Steam's English guide name, secret picture and "Online?", RA's columns, modes, star and order menu); `utils/achievementTable.test.ts`;
  `RevealSecretButton.test.tsx`. Checked by breaking the deep link's unfold by hand: 3 contract tests failed.
- *Docs:* `docs/platform-shells.md` (where a shell lives, an adapter's props, the contract suite, what stays per platform, the steps),
  linked from `CLAUDE.md` (index and "Look before writing") and `docs/README.md`; `docs/architecture.md` → Components.
**Why** — #125: the table was written three times (four with RA's), 2,079 lines with RA (1,556 without, the audit's 1,554), and the copies
had drifted. Now 1,163 lines for the four: 857 shared, 306 in adapters.
**Decisions** — *Generic over the platform's item:* the shell reads `CompareAchievement` and hands the adapter's slots a `TableEntry<T>`
(`{ item, row, order }`), so an adapter reads its own fields typed and the shell never switches on a platform for something an adapter can
say. `InsightAchievement` was not used: it lacks grade, gamerscore, anchor and hardcore. *Data before flags:* the ring and RA's "Hardcore ·
date" line come from `grade` / `hardcore`; the only flags are `keepSecretIcon` (Steam) and `pinInTitle` (RA's star beside the name, kept
where it was). The favourites and reveal hooks were not merged (that is family 6, HK-02/HK-18): the adapters map them to `pins` / `reveal`.
**Visible changes (drifted copies, fixed)** — *RA's order ran backwards:* its comparators were already descending and the default direction
reversed them again, so the first click on Points, Players or Earned showed the fewest or the oldest (locked first) under a "descending"
head; now most and newest first, locked last, as on the other three. *RA's star* is the shared pin button: its name says what it pins
("Add to achievements to get: X", it said only "Add…"), and on the phone card it has a focus ring and sits on the right. *RA's phone card*
is the shared card: 48 px badge ringed hardcore or softcore (only hardcore was, in the warning colour), "10 pts", the unlock date or "Not
earned yet", "x% have it" and the type tag on one line; the author line and the hardcore count are no longer on the phone card (both are in
the detail window). A filter that leaves nothing on RA shows the line without an empty table head. RA's locked rows say "Not earned yet" to
a screen reader. *Xbox's phone card ring* is the accent (it was green while its row's was the accent). *The eye* uses the library's
`focus-ring` (was a PSN-blue or green ring) and `rounded-icon` (a circle in the round design as before, a soft square in the slanted one: the
guard refuses a hand-set round button). *Steam* rows carry their anchor as `id` like PSN's and Xbox's, and a malformed `#ach-%…` fragment no
longer throws (it crashed the page). Rows and cards mark their anchor with `data-anchor` (was `data-trophy` / `data-achievement` / `data-ach`).
**Open — this family** — *Rarity, descending:* the copies' comment said an unknown rarity sorts last "whichever way", but the code (and
Steam's test) put it first when reversed; kept as the code did, ask the owner. Not looked at in a browser: RA's table and phone card (2560
and 390 px, both designs, Firefox), and the eye's corner in the slanted design. If the owner wants the author or hardcore count back on
RA's phone card, it is a `card` chip on its column. `useAchievementTable` is tested through the contract suite, not with `renderHook`.
**The nine families of #125, in the issue's order (all done; what is left is under "Open — what is left of #125")** (one PR each, or smaller; read `docs/platform-shells.md` first; sizes are
the audit's of 2026-11-06, re-measure: #120 already swept focus rings, platform hex, retries and kickers in these files):
1. DONE The game page table (D1-01), above.
2. DONE (2026-11-10, `refactor/125-platform-shells-2`; below, "Done — families 2, 4 and 9") **Group game cards** (B-01): `groups/sortable-item/SortableItem.tsx` (RA, 195), `steam-sortable-item/SteamSortableItem.tsx` (181),
   `psn-sortable-item/PsnSortableItem.tsx` (165), `xbox-sortable-item/XboxSortableItem.tsx` (166). *Keep:* where each reads its data (its
   context), RA's softcore/hardcore bar, the achievements grid in the panel. *Drifted:* RA's panel slides open (`inert` + grid rows), the
   others mount with `{open && …}`: pick RA's and say so; the "▼" rotated by inline style → `IconChevronDown`; completion ring colours.
   *Traps:* dnd-kit's sortable wrapper and grip must stay the drag handle; Steam's panel uses `steam-game-item/steam-game-item-achievements/`
   (D1-08: it belongs to groups); RA's panel reads `useGameProgression`.
3. DONE (2026-11-10, `refactor/125-platform-shells-3`; below, "Done — family 3") **Home rows and profile pieces** (A-02, A-03, A-06, A-07; ~1,760 lines, split it): stat-pill rows `main-page-charts/MainPagePointsStats.tsx`
   (RA) and `main-page-{steam,psn,xbox}-stats/`; pinned rows `main-page-pinned-games/{pinned,steam-pinned,psn-pinned,xbox-pinned}-game-row/`;
   nav cards `main-page-charts/main-page-{steam,psn,xbox}-nav/` (+ `MainPageBrowse`'s ternary, `SECTIONS` copied in `MainPageConsoleNav`);
   profile `main-page-profile/main-page-profile-{psn,st,xbox}/` (wrappers, `Linked`, `Game`, trophies/achievements, stats). *Keep:* each
   platform's own pills (Steam level + two weeks, PSN level + platinum, Xbox gamerscore + total, RA global rank), RA's soft/hard bar.
   *Drifted:* the streak pill is tier-coloured on RA only (`streakInk(streakTier(n))`); the rule says tier everywhere, so the other three
   change colour (visible: say it). *Traps:* the profile wrappers' `!isLinked` branch is dead (`MainPlatformContext` only picks a linked
   platform): delete it with `T.profileSt.signIn` and its guard exceptions; the home keeps its own keyframes and its profile column's
   min-height (`homeFit`); sections land whole (skeleton until everything is in, `docs/performance.md`); pinned rows are dnd-kit sortables.
4. DONE (see "Done — families 2, 4 and 9") **Status cards** (D2-01, D1-04): `statusGameList/StatusGameItem.tsx` (RA, 206), `steam/steam-status-game-item/` (148),
   `psn/psn-status-game-item/` (129), `xbox/xbox-status-game-item/` (129). *Keep:* chips (RA's console colours from `constants/index.ts`,
   still on the guard's `tag` pending list), progress lines (`PsnTrophyCounts`, `XboxGamerscore`), the completion date (`docs/library.md`:
   `completedAt`, Steam's last unlock, RA's award; never `lastPlayed`), the `*LibraryDetail` panel, hide and pin. *Traps:* Steam builds
   `/steamGame/${id}` by hand where the others call `gameHref` (on someone's profile it leaves the subject: a behaviour change, ask);
   `isComplete` is recomputed inline; the "▼" glyph; the Completed lists order by completion date (#99); `useExclusiveOpen`.
5. DONE (2026-11-10, `refactor/125-platform-shells-4`; below, "Done — family 5", with what was left out: D1-15, D1-16) **Badge grids, feed rows, category cards and sections, expanded layout** (D1-02…06, with D1-09, D1-15, D1-16, D1-20; ~2,000 lines, do it
   as four PRs in this order): grids `psn-trophy-grid/PsnTrophyGrid` (207), `xbox-achievement-grid/` (168), `steam-achievement-grid/` (167),
   RA `achievement-grid/AchievementGrid` (243); feed rows `PsnGameItem`, `XboxGameItem`, `SteamGameItem`, `RaGameItem`, `PsnCollectionItem`;
   sections `{psn,xbox,steam}-category-section/` + `SteamStatusGameList`; expanded `{psn,xbox,steam}-recently-played-expanded/`,
   `PsnCollectionExpanded`, `RARecentlyPlayedExpanded`. *Reuse:* the per-item `*CompareItem` mappers, `TableEntry`, `earnedRing`,
   `RevealSecretButton` (already in both grids). *Keep:* grade rings, PSN's groups inside the grid (`trophiesByGroup`, `PsnTrophyGridGroup`),
   collections fold only in the feed (`docs/platforms/psn.md`), `XboxPartialListNote`, RA's soft bar. *Traps:* `achievementAnchor` lives in
   `SteamAchievementGrid` and three utils import it (move it first, D1-08); `PsnTrophyGrid`'s `GRADE_RING` copies `TROPHY_GRADE_RING`; no Xbox
   read may be added per card (150 calls an hour for the app).
6. DONE (2026-11-11, `refactor/125-platform-shells-5`; below, "Done — families 6 and 7") **Favourite hooks and the PSN/Xbox providers** (HK-02, HK-04, with HK-18): `hooks/usePsnFavoriteTrophies` (96), `useXboxFavoriteAchievements`
   (96), `useSteamFavoriteAchievements` (117), `useRaFavoriteIds` (86); `context/PsnGamesDataContext`, `XboxGamesDataContext`;
   `useRevealedTrophies` / `useRevealedAchievements`. *Keep:* RA's providers (retry loop, `useRetryingRead`) and Steam's two-step library stay
   as they are (only the PSN/Xbox twins merge); each source's id column (`psn_trophy_id`, `xbox_achievement_id`, `steam_apiname`,
   `achievement_id`) and RA's POST body; the reveal hooks' stored keys (synced preferences). *Drifted:* Steam resets its stars on another game
   (`useWhenChanged`), the others show the old game's until the answer; RA has no `canPin`/`error` and does not wait for `authenticated`.
   *Then:* the table adapters' `pins` / `reveal` lines become one call each. Providers load on their first reader and memoize their value
   (`docs/performance.md`, HK-03).
7. DONE (2026-11-11, same branch; below, with D1-15 and D1-10) **Game page routes' states** (AP-03): `app/(main)/psnGame/[id]/page.tsx`, `steamGame/[appId]/page.tsx`, `xboxGame/[id]/page.tsx` (304 lines),
   the retry in `gameInfo/[gameId]/page.tsx`; with D1-15 (`user-game-page/*` bodies, the width trio ×12). *Keep:* each platform's failure words
   (`docs/platforms/README.md`: private vs refused vs busy), Xbox for admins only. *Traps:* the pages hold their skeleton while the session is
   read (#118: a full load of an Xbox page was a 404 before); a game 404 answers HTTP 200 (streaming, `notFound()` on the client); the empty
   case is handled by the page before the table (the table's own empty state only fires for RA).
8. DONE (2026-11-11, `refactor/125-platform-shells-6`; below, "Done — family 8") **Link and unlink** (AP-02, B-06, E-10): routes `api/updateRaUser`, `api/psn/link`, `api/xbox/link`, the four unlink routes ↔
   `api/admin/users/accounts/route.ts` → `lib/platformLinks.ts`; account `user-psn-card-form` / `user-xbox-card-form` (one form), the identity
   block in `UserPlatforms`, `UserSteamCard`, `UserPsnCard`, `UserXboxCard`, RA's card inline in `UserPlatforms` and copied in
   `ConnectAccounts`; admin `AdminLinkedAccounts` (the 36-line block ×4) and `AdminUserCard`. *Keep:* user and admin routes keep their own
   auth, validation, logging (`logAdminAction`) and answers; users link Steam only through Steam (admins type); RA keys sealed (`readRaKey`,
   `raid_hash`); PSN/Xbox ids not unique on purpose; link mails; `onPlatformLinked`. *Traps:* the housekeeping differed (the audit found the admin PSN/Xbox
   link clearing the cache and the user one not; #118 fixed only the admin unlink): check again, the owner picks; Steam unlink clears `steam_login_id` and forgets `steam_unlocks`. No migration.
9. DONE (see "Done — families 2, 4 and 9") **Renames** (D1-08), alone because it touches many imports: `steam/steam-pin-achievement-button/SteamPinAchievementButton` →
   `pin-achievement-button/PinAchievementButton` (the table shell, the grids, `AchievementDetailModal`), `achievementAnchor` → `utils/steamTitles.ts`
   `steamAchievementAnchor`, `RARecentlyPlayed` → `RecentlyPlayedFeed`, `steam-game-item-achievements/` out of `steam-game-item/`, the
   show/hide-achievements keys RA reads from `T.steam` into a neutral namespace (nine languages). `SteamSortableHeader` is already gone.

**Done — families 2, 4 and 9** (`refactor/125-platform-shells-2`, one commit each, 2026-11-10; the shells follow `docs/platform-shells.md`):
- *Family 2, group cards:* `groups/group-game-card/GroupGameCard` (dnd-kit sortable, grip, remove, the sliding panel; its view model is
  `GroupGameCardView` in `types/gameCard.ts`) and the four adapters at their old paths (`SortableItem` 79 lines, `SteamSortableItem` 74,
  `PsnSortableItem` 68, `XboxSortableItem` 75; RA's panel, which reads `useGameProgression`, is `sortable-item-achievements/`). 707 lines
  → 464, plus the shared pieces below. Contract: `GroupGameCard.contract.test.tsx` (4 platforms × 8, finished-mark × 3); each adapter's test
  keeps only its own (live vs stored numbers, Xbox's unknown total and play time, RA's two modes and points).
- *Family 4, status cards:* `status-game-card/StatusGameCard` (open state through `useExclusiveOpen`, hide, pin, `LibraryDetailRow`,
  `StatusGameCardView`) and the four adapters (`StatusGameItem` 73, `SteamStatusGameItem` 68, `PsnStatusGameItem` 55, `XboxStatusGameItem`
  57; RA's awards, lines and detail are `statusGameList/status-game-item-{awards,lines,detail}/`). 612 lines → 449 plus the shared pieces.
  Contract: `StatusGameCard.contract.test.tsx` (links, progress, hide/pin as the right source, detail row per list, exclusive open,
  finished mark, play time, finished-vs-last-played date). Checked by breaking `inert` and the exclusive-open key by hand: both suites fail.
- *Shared by both (`game-card-*/`, 166 lines):* cover (`COVER_IMAGE`, ring by `CoverRing`), title, mark (the ★ chip), progress (text + bar +
  %, green only in the text and the %), line, playtime, dates (`validCompletionDate` → "Finished" in Completed else "Last played"),
  platform tag, expand button; `ra-console-tag/RaConsoleTag` (a `Tag` now, so the two `tag` entries for these files left
  `uiGuard.pending.json`).
- *Family 9, renames:* `SteamPinAchievementButton` → `pin-achievement-button/PinAchievementButton`; `achievementAnchor` →
  `utils/steamTitles.ts` `steamAchievementAnchor` (`gameCompare`, `gameInsights` and `pinnedView` no longer import a component);
  `RARecentlyPlayed` → `recently-played-feed/RecentlyPlayedFeed` (its `ra-recently-played-expanded/` moved in with it, name kept: family 5);
  `steam-game-item-achievements/` up to `steam/`; `T.steam.showAchievements` / `hideAchievements` → `T.cards.*` in all nine languages
  (Xbox keeps its own).
- *Visible changes (drifted copies, fixed):* **(a)** the focus ring on the grip, the title and the expand button is the accent (`focus-ring`) on
  all eight cards; Steam, PSN and Xbox used their platform colour. **(b)** Steam, PSN and Xbox group cards slide their panel open like RA's
  (`inert` + grid rows) instead of popping in; it is built the first time it opens and kept, so closing slides. **(c)** The "▼" glyph is an
  `IconChevronDown` (16 px, was a 12 px glyph) on all eight cards. **(d)** The Xbox group card's empty detail line was a plain space, so
  it collapsed and the card was shorter than the others; it keeps its room now. **(e)** PSN and Xbox status cards read the finish date through
  `validCompletionDate` like Steam's: an unparseable one falls back to "Last played" instead of "Finished · —". **(f)** RA's group title link
  takes `min-w-0` like the others. Everything else (ring colours, chips, texts, order of lines) is as before.
- *Left as it was, on purpose:* RA's group card has no done ring or chip (the status card has the hardcore ring; the group never had either);
  `GameCardProgress` is one more "bar + %" next to D2-04's 22 copies: moving it (with `LibraryEntryProgress`) into `ui/` and replacing the
  copies in `main-page/*`, `RaGameItem`, `PsnCollectionItem`… is still open, as is giving the pinned rows and the feed rows (`RaGameItem`,
  `SteamGameItem`, `XboxGameItem`) the same expand button and cover (families 3 and 5; they still draw "▼" by hand).
- *Not looked at in a browser:* the group page and the category lists at 390 and 2560 px, both designs, Firefox; the chevron and the slide
  on Steam, PSN and Xbox group cards in particular.

**Done — family 3, the home's pieces** (`refactor/125-platform-shells-3`, one commit per sub-family, 2026-11-10; shells follow `docs/platform-shells.md`):
- *Stat pills (A-02):* `main-page-period-stats/MainPagePeriodStats` (today / week / month / average / streak, the period maths, the three
  lazy modals, the skeleton; `measure` points or unlocks, `unit`, `before` / `after` for the platform's own pills, which keep their room
  while they load) and four adapters (`MainPagePointsStats` 49 lines, Steam 50, PSN 48, Xbox 47). 411 → 313. Contract:
  `MainPagePeriodStats.contract.test.tsx` (4 platforms × 5, own-pills × 3).
- *Nav cards (A-06):* `main-page-browse/main-page-platform-nav/MainPagePlatformNav` + `main-page-platform-nav-section/`, the three adapters
  (21 lines each) and `browseSections.ts` (`BROWSE_SECTIONS`, the lists' emoji and slug, shared with the RA console nav). The nav cards and
  `MainPageConsoleNav` moved from `main-page-charts/` into `main-page-browse/`, their only user; `MainPageBrowse` picks by a map, not a ternary.
  270 → 187. Contract: `MainPagePlatformNav.contract.test.tsx` (3 × 4).
- *Pinned rows (A-03, A-05):* `main-page-pinned-games/pinned-game-card/PinnedGameCard` (the sortable wrapper, handle, cover, title, bar, unpin,
  opening; the view model is `PinnedGameCardView` in `types/gameCard.ts`; `placeholder` keeps the sortable slot while loading, on error or for a
  pin whose game is gone) and four adapters; `pinned-game-missing/` is the PSN / Xbox "unlinked" row. `GameCardCover` got `compact`
  (`COVER_ROW_IMAGE`, 56 px). 517 → 376. Contract: `PinnedGameCard.contract.test.tsx` (4 × 5, gone × 2). Checked by breaking the open
  panel by hand: 4 tests failed.
- *Profile column (A-07):* `main-page-profile-linked/MainPageProfileLinked` (skeleton, error card, refresh on the own page only, order of
  card / game / recent), `main-page-profile-library-game/` (the PSN and Xbox last-game card), `main-page-profile-recent/MainPageProfileRecentList`
  (one mapping per platform, RA included). 625 → 619 only: the shells took the glue, but the platform's own headers, stats and hooks are the
  bulk and stay. Contracts: `MainPageProfileLinked.contract.test.tsx` (3 × 5) and `MainPageProfileRecentList.contract.test.tsx` (4 × 3, 3 × 1);
  the adapters' tests keep only their own (level, status, country, grade, gamerscore, featured game).
- *Visible changes (drifted copies, fixed):* **(a)** the streak pill is tier-coloured (`streakInk(streakTier(n))`) on Steam, PSN and Xbox, as
  RA's was; they were `text-accent`. **(b)** RA's pinned row opened from a `div role="button"` with a button inside it (no Space, a "▼" with no
  label); it is a real expand button now, like the others. **(c)** On every pinned row the whole header opens the achievements (a button
  stretched over it, as the group and status cards do); Steam, PSN and Xbox opened only from the chevron. The grip, title, cover link and
  unpin sit above it. **(d)** The chevron is the shared 16 px `GameCardExpandButton` (was a 14 px one, or a "▼" glyph on RA). **(e)** The focus
  ring on the pinned rows' grip, title and chevron is the accent (`focus-ring`); Steam, PSN and Xbox used their platform colour. **(f)** The
  pinned cover is the shared `GameCardCover`: it takes the hover ring of the other cards, and RA's is out of the tab order and hidden from a
  screen reader like the others (it duplicated the title link). RA's console icon has no alt (the name follows it). **(g)** The Steam nav
  icons go through `GameIcon` (Steam's own fallbacks) like PSN's and Xbox's, and the nav counts hold a placeholder while loading instead of
  a "—". **(h)** The aria-busy skeleton of the stat pills is on RA's row too.
- *Left as it was, on purpose:* the stats figures of the profile (`MainPageProfile*Stats`, 4 files of one grid of `Figure`s each: the figures are
  each platform's own); `MainPageProfileStGame` and `MainPageProfileRaGame` (Steam's running game and RA's hardcore bar differ from the
  library games); `MainPageProfileRa` (it has no loading / failure of its own: its page does); A-04 (static modal imports) is already done in
  the stats shell; `MainPageCharts`' per-platform ternaries (A-20) and the dead wrappers' `!isLinked` branch and `T.profileSt.signIn` (A-07,
  A-23) were already gone when this started. The pinned rows keep mounting their panel only while open (the group cards slide theirs): the
  pinned section shows one open row alone, so there is nothing to slide to.
- *Not looked at in a browser:* the home at 390 and 2560 px, both designs, Firefox: the pinned rows' stretched header (does the whole row
  still drag by its grip and open by a click elsewhere?), the profile column's height across tabs (`homeFit`, the min-height), and the stat
  pills' streak colours on each platform's tab.

**Done — family 5, grids, feed rows, sections and the opened game** (`refactor/125-platform-shells-4`, one commit per part, 2026-11-10; shells follow `docs/platform-shells.md`):
- *Badge grid (D1-02, D1-12 in part):* `badge-grid/BadgeGrid` (generic over the platform's item; the tooltip in `hooks/useBadgeTooltip`, one
  badge in `badge-grid-badge/`, the tooltip's "x% have it" and "Earned" chip in `badge-tip-parts/`; the adapter's slots are `name`, `label`,
  `href` or `onSelect`, `ring`, `icon`, `secret` + `reveal`, `pins`, `tip`, `corner`, `sections`). `AchievementGrid` (167 lines, was 231),
  `SteamAchievementGrid` (67, was 155), `PsnTrophyGrid` (88, was 194; its DLC folds are the `sections` slot, its ring is `TROPHY_GRADE_RING`,
  the `GRADE_RING` copy is gone) and `XboxAchievementGrid` (69, was 161) are adapters at their old paths. RA keeps its image preloading and
  its window; the shell's `loading` prop holds skeletons for what is shown and the badges out of sight until then. 741 → 391 + 337 shared.
  Contract: `BadgeGrid.contract.test.tsx` (4 platforms × 6, pins × 2 for three, secrets × 2 and the eye × 2 for the ones that have them, RA's
  window). Checked by taking away `onBlur`: 4 tests failed.
- *Feed row (D1-03):* `feed-game-card/FeedGameCard` (the controlled-or-local open state, the stretched expand button, links, chip, bar, facts,
  pin; the view model is `FeedGameCardView` in `types/gameCard.ts`, the clock-and-hours fact is `feed-game-card-playtime/`) and five
  adapters (`RaGameItem` 85, `SteamGameItem` 64, `PsnGameItem` 57, `XboxGameItem` 61, `PsnCollectionItem` 59). 693 → 326 + 144 shared.
  `PLATFORM_LOGO` is now exported by `GameCardPlatformTag` (the section shell uses it too). Contract: `FeedGameCard.contract.test.tsx`
  (5 platforms × 6, the link and pin ones for the four that have them, play time for the three that have it).
- *Category section (D1-05):* `platform-category-section/PlatformCategorySection` (the hook's result, how to count and preview, the words) and
  three adapters (`PsnCategorySection` 52, `XboxCategorySection` 52, `SteamCategorySection` 60 with its partial-progress note);
  `SteamStatusGameList` (a one-caller wrapper) is gone. 292 → 164 + 112. Contract: `PlatformCategorySection.contract.test.tsx` (3 × 8).
- *Opened game (D1-06, D1-09):* `game-expanded-layout/GameExpandedLayout` (ring, chart, grid, side panel: the four panel strings once, the
  ring and the chart's `isLoading` inside it), `badge-grid/lazy-badge-grid/LazyBadgeGrid` (skeleton → failure with retry → "nothing" → the
  grid) and `badge-grid-skeleton/`. `Psn-`, `Xbox-`, `SteamRecentlyPlayedExpanded` and `PsnCollectionExpanded` (50, 53, 57, 71) and
  `RaRecentlyPlayedExpanded` (75; renamed from `RARecentlyPlayedExpanded`, now a default export like its siblings) use the layout; the
  three `*GameItemTrophies` / `*GameItemAchievements` of the group cards use `LazyBadgeGrid` (46, 46, 43). 572 → 441 + 114 shared. Contract:
  `GameExpandedLayout.contract.test.tsx` (PSN, Xbox, Steam × 7; the collection and RA keep their own tests).
- *D1-20:* `asCategory` is one function in `utils/utils.tsx`, not four.
- *Visible changes (drifted copies, fixed):* **(a)** the badge's focus ring is the library's accent (`focus-ring`) on all four grids; PSN, Xbox
  and Steam used white (little contrast on a light theme), RA the accent. **(b)** RA's badges open their tooltip at once on keyboard focus, as the
  other three did (RA waited 450 ms); and its hover timer no longer stacks. **(c)** A badge with no picture shows the "?" stand-in on Steam
  and RA too (a blank grey square before). **(d)** RA's grid is a list (`ul` / `li`) like the others. **(e)** The focus ring on the feed row's
  title and expand button is the accent on Steam, PSN, Xbox and the collection (their platform colour before); RA's already was. **(f)** The
  PSN collection's row has its icon with the same shadow as the other rows, and the focus ring of its expand button is around the progress
  block (it was around the whole card): its title and icon are plain text now but the whole row still opens (the button is stretched over it,
  as in the other rows). **(g)** The category sections' loading skeleton reads `STATUS_GRID_COLS` like the list (adds `items-start` and
  the dense flow, no change in columns).
- *Left as it was, on purpose:* the feed row's chevron is inside its own stretched button, a 14 px `IconChevronDown`, not the 16 px
  `GameCardExpandButton` of the status and group cards (the whole body is the button there, so a separate chevron button would nest); RA's
  `SortableItemAchievements` keeps its own skeleton / failure / empty (it asks for the game on first open and shows `SectionFallback`); Steam's
  tooltip chip colours stay literal per platform (D1-14, platform tokens are separate).
- *Left out:* D1-15 (the user game page bodies, in family 7 with the routes' states) and D1-16 (the blurred hero backgrounds ×4: they were not
  in this round's parts; the four tuned values would pass as props to one `GameHeroBackdrop`); D1-10 (the three "rarest earned" side panels, whose
  Steam link still leaves the viewed profile: ask the owner before unifying).
- *Not looked at in a browser:* the badge grids at 390 and 2560 px, both designs, Firefox (the focus ring on an earned badge, RA's `ul`
  against the old `div`); the feed rows (does the PSN collection's focus ring look right, do the rows still stretch to the feed's height);
  the category pages' loading skeleton; an opened game in the feed at 1280×800 and ~800×450.

**Done — families 6 and 7, hooks, providers and game page states, plus D1-10** (`refactor/125-platform-shells-5`, one commit per part, 2026-11-11;
shells follow `docs/platform-shells.md`). Non-test source 1,459 → 1,019 lines (−440), tests +692 −515:
- *Pins (HK-02):* `hooks/useAchievementPins(spec, gameId, gameTitle, extra?)` replaces `usePsnFavoriteTrophies`, `useXboxFavoriteAchievements`,
  `useSteamFavoriteAchievements` and `useRaFavoriteIds`. A `PinSpec` per platform (`RA_PINS`, `STEAM_PINS`, `PSN_PINS`, `XBOX_PINS`: source, the
  row's id column, the id's name in the query and body, `idOf`) is all that differs; it answers `{ pins, error }` where `pins` is the table's
  `PinControl`, so every adapter's pins line is `pins={pins}`. Contract: `useAchievementPins.test.ts` (4 platforms × 9). Checked by taking
  away the rollback: 8 tests failed. RA's pin body now carries `source: 'ra'` and its list read is `source=ra&gameId=` (the route reads a missing
  source as RA, so the same answer); its unpin is `?achievementId=&gameId=` (the route reads `achievementId` first).
- *Reveal (HK-18):* `hooks/useRevealed(byDefault, idOf)` (returns the table's `RevealControl`) replaces `useRevealedTrophies` /
  `useRevealedAchievements`; `hooks/useStoredSwitch(key, off, on)` is under `usePsnRevealHidden`, `useXboxRevealSecrets` and
  `usePsnPlatinumCompletes` (the stored words `conceal`/`reveal`/`full`/`platinum` are the synced keys' values: unchanged).
- *PSN and Xbox libraries (HK-04, HK-03):* `context/consoleLibrary.tsx` → `createConsoleLibrary({ source, url, errorFrom, always })` returns
  `{ Provider, useData }`; the platform's provider is the session id plus (PSN) the platinum map, and `usePsnGamesData` / `useXboxGamesData`
  are `useData`. Loads on its first reader (`request()`), never at mount, and the value is memoized now (a session update no longer
  re-renders every reader). 293 → ~150 + the two adapters. RA's providers and Steam's two-step library are untouched.
- *Platform reads (#119's Open, HK-06/07):* `hooks/usePlatformRead(url, spec)` (loading derived from "no answer for this url", the effect only
  starts the fetch, retry is a handler, one fetch per url through `fetchShared`) replaces the `hasFetched` refs of `usePsnSummary`,
  `useXboxSummary`, `useSteamProfile`, `usePsnTrophies` and `useXboxAchievements`. `fromRa…fromXbox` (`gameInsights.ts`) are the per-item
  compare mappers plus points, kind and link.
- *Game page states (AP-03, D1-15):* `components/game-page-states/` (`GamePageNotLinked`, `GamePageLibraryError`, `GameTableState` = skeleton /
  error with hint and retry / empty / the table, `GameTableLoading`, `GAME_SECTION_WIDTH`) used by the PSN, Steam and Xbox routes;
  `user-game-page/user-game-compare-body/UserGameCompareBody` and `user-game-not-in-list/` by the four user game bodies; the shared props type
  moved to `types/userGamePage.ts`. Kept from #118: the session is waited for (`status === 'loading'` → skeleton) before a 404 or "not
  connected", a game 404 is `notFound()` on the client, Xbox for admins only, an Xbox library that cannot be read says try later with a retry.
- *D1-10:* `rarest-earned/RarestEarned` (rows from a 20-line adapter per platform, `ring` for the picture's colour); the link stays on the
  viewed profile (`gameHref(source, id, subject)`, #118's decision). Contract: `RarestEarned.contract.test.tsx` (3 × 6).
- *Xbox calls: the same.* `usePlatformRead` asks once per url (`fetchShared`, the same function the old hooks called) and no retry loop was
  added; `createConsoleLibrary` still loads on the first reader and for an enabled account only. `usePlatformRead.test.ts` counts the calls of
  `useXboxAchievements`, `useXboxSummary` (and none for a user who may not use Xbox) across re-renders. The pin read for Xbox is one GET per
  game page as before (`/api/favorites` is our database, not OpenXBL).
- *Visible changes (drifted copies, fixed):* **(a)** PSN's game page says "could not load your games" with the reason and a retry when its
  library fails, instead of a 404 (pending from #118). **(b)** Pins reset on another game on every platform (Steam did; the rest showed the
  old game's stars until the answer). **(c)** RA's star is only offered to a signed-in viewer on their own page, like the other three (it was
  always shown; on a signed-out or someone else's page the read just failed); RA waits for the session before reading its pins. **(d)** The rarest
  panels' link focus ring is the accent on all three (platform colour before). **(e)** On RA, `fromRa` reads an empty hardcore date as none
  (`||`, as the compare table did; `??` before): only matters for a `''` that RA does not send.
- *Left out:* the `hasFetched` hooks are not providers (each page reads its own; several readers of one url already share the request while
  it is in flight), so "first reader" is the reader mounting; `usePsnCollectionTrophies` is a third copy of the trophy fetch (not in the list,
  left); D1-16 (blurred hero backgrounds); the RA game route (`gameInfo/[gameId]`) keeps its own error screen (its retry already is `Button`).
- *Not looked at in a browser:* the three game pages' error and empty cards (now `SURFACE` + `Button`, same classes), PSN's new library error,
  the user game pages at 390 and 2560 px, the rarest panels' focus ring in both designs.
**Done — family 8, link and unlink** (`refactor/125-platform-shells-6`, one commit per part, 2026-11-11; shells follow
`docs/platform-shells.md`). The 18 files of the family 1,583 → 1,405 lines with the four new ones (−178); tests +677 −503:
- *SQL (AP-02):* `lib/platformLinks.ts` (67 lines): `linkSql` / `unlinkSql` from one column table (`LINK_COLUMNS`, `UNLINK_COLUMNS` = the link
  plus Steam's `steam_login_id`), `saveRaLink` (seals the key: `"raUser"`, `rausername`, `raid`, `raid_hash`), `saveLink` (admin Steam, PSN,
  Xbox), `unlinkPlatform` (the UPDATE, then `clearUserCache`, Steam's `forgetUnlocks` — unlocks and play time — and `forgetUser`; throws only
  when the write fails, before anything else is touched) and `PSN_ONLINE_ID` (was written twice). Used by `updateRaUser`, `psn/link`,
  `xbox/link`, `unlinkRaUser`, `steam/unlink`, `psn/unlink`, `xbox/unlink` and `admin/users/accounts`. Every route keeps its own auth
  (`requireSession`, `requireXboxUser`, `requireAdmin` first), checks, status codes and bodies, `logAdminAction` (same action and data),
  `onPlatformLinked` where it was, and mails (`sendSteamLinkNotice` on the user's Steam unlink; the callback's link mail is untouched).
  Steam's OpenID callback (`linkSteam`) keeps its own SQL: it is the only writer of `steam_login_id`. The sign-up's INSERT (`api/users`)
  stays: it writes the whole row. Column names are constants; every value is a parameter.
- *How it is held to "the same":* `lib/platformLinks.test.ts` pins the generated SQL character for character against the eight strings the
  routes wrote by hand (and the `RETURNING username, email` of Steam's user unlink). `app/api/platformLinks.contract.test.ts` (61 tests with
  the lib's): `describe.each` over the four user unlinks (401 signed out with no query; 200 `{ ok: true }`, the exact SQL with `['7']`, cache,
  user row, Steam unlocks only for Steam; a failed write is the same 500 body per route and touches nothing), the three user links (exact
  SQL and values, `forgetUser`, `onPlatformLinked(7, platform)`, no cache clear; a failed write is the same 500 and nothing is scored), the
  four admin unlinks and links (a locked panel gets the auth answer and nothing runs; exact SQL with `[11]`; the same housekeeping;
  `logAdminAction` with the same action and data; no mail, no scoring; a failed write is a 500 and nothing is logged); Steam's mail; Xbox's
  403 for a non-admin. The four unlink route tests and the admin test's unlink cases moved into it; each link route's own test keeps its
  platform's checks. Checked by moving `forgetUnlocks` to PSN by hand: 6 tests failed.
- *Account cards (B-06):* `UserPlatformCard` takes `identity` as data (`{ avatar, fallback, name, id, note }`, drawn once) and `disconnect`
  (`{ label, busyLabel, run, done }`: the card draws the danger `Button`, holds it while it runs, toasts `done` or `T.toast.unlinkFailed`);
  `action` is only the not-connected control. `user-platform-link-form/UserPlatformLinkForm` replaces `UserPsnCardForm` and `UserXboxCardForm`
  (ids `psn-online-id` / `xbox-gamertag`, max 16 / 20 kept). `user-ra-card/UserRaCard` (its stats, the RA modal, `hint` for the connect screen)
  leaves `UserPlatforms` (now 26 lines) and replaces the copy in `ConnectAccounts`. The link hooks lost `isUnlinking` (the card holds it).
  Contract: `UserPlatformCard.contract.test.tsx` (4 × 3, form × 3 for PSN and Xbox); the adapters' tests keep their own numbers and errors;
  `UserRaCard.test.tsx`. Checked by toasting success on a failed unlink: 4 tests failed.
- *Admin panel (E-10):* `utils/adminPlatforms.ts` (`ADMIN_PLATFORMS`: name, the two fields — linked id, shown name — and the boxes;
  `adminAccount`, `adminAccountChanges`) drives `AdminLinkedAccounts` (226 → 133, `PlatformLogo` and `Button`) and `AdminUserCard`'s rows
  (4 × 6 lines → one map). Contract: `AdminLinkedAccounts.test.tsx` (4 × 3: link sends every box and reports, a refusal in its own block,
  linked shows the account and unlinks). Each block is a named `group`.
- *Visible changes (drifted copies, fixed):* **(a)** RA's Disconnect is held while it runs, like the other three (it could be pressed twice;
  RA has no "Disconnecting…" text, so its label stays). **(b)** Admin: Unlink is the library's danger `Button` (`sm`, tinted with a ring) instead
  of a hand-set red text button; the logos go through `PlatformLogo`, so RA's is 10 px tall like everywhere else `PlatformLogo` draws it (was
  12); on the user cards an unlinked logo is `opacity-30 grayscale` on all four (Steam, PSN and Xbox were a 30 % grey). **(c)** Admin: an account
  linked with no name shows its id on the user card too (a Steam account whose persona Steam did not send showed "—" there while the
  linked-accounts block said linked). **(d)** The admin Xbox link `return`ed its handler's promise without `await`, so a failed write escaped
  the route's `catch` (an unhandled rejection); it is the route's own 500 `Internal error` now. **(e)** `ConnectAccounts` lost the stale
  comment that Steam's name is typed there.
- *Kept as it was, on purpose (the owner's call, not drift to fix blindly):* **the cache on link.** A user's RA, PSN and Xbox link and the
  admin's RA link only drop the cached user row; the admin's Steam, PSN and Xbox links also `clearUserCache`. Both sides are written as they
  were and the contract pins each. Neither is clearly right: PSN, Xbox and Steam caches are keyed by the platform's account, so clearing after
  the link only throws away the summary the link itself just read (one more OpenXBL call on Xbox's 150 an hour), while RA's are keyed by our
  user id (`ra:…:<userId>:…`), so linking a *different* RA account straight over a linked one (the admin route accepts it; the account page
  only offers linking once unlinked) would serve the old account's settled year buckets. If the owner wants one rule: clear on link for RA
  only, or clear before the verify read. **The admin's Steam unlink mails no one** (the user's does): admin changes are logged instead, as
  admin links are.

**Open — what is left of #125** (nothing blocks closing the issue; these are follow-ups or the owner's calls):
- *Owner's calls:* the cache on link and the admin Steam unlink mail (above); rarity descending in the table (family 1: an unknown rarity
  sorts first when reversed); whether RA's phone card gets its author / hardcore count back (family 1).
- *Not done, outside the nine families:* D1-16 (the four blurred hero backgrounds → one `GameHeroBackdrop` with the tuned values as props);
  `GameCardProgress` into `ui/` with D2-04's 22 "bar + %" copies; the pinned and feed rows' own chevrons (families 3 and 5);
  `usePsnCollectionTrophies` (a third copy of the trophy fetch); the twin `usePsnLink` / `useXboxLink` (link by name, same shape); the RA game
  route's own error screen; `useAchievementTable` has no `renderHook` test of its own (the contract covers it).
- *Never looked at in a browser* (390 and 2560 px, both designs, Firefox): the game page table and RA's phone card, the group and status
  cards, the home's pinned rows and stat pills, the badge grids, feed rows and opened games, the game pages' states, and now the account
  cards (RA's held Disconnect, the identity block), `ConnectAccounts` and the admin panel's linked accounts and user cards.
**Watch out** — `toRow` and `items` must be stable (a module-level mapper, or `useMemo`): the deep link's reset runs when `items` changes,
and an inline sort would reset it every render. The deep link looks for `data-anchor` on rows and cards; `anchor` is unencoded and the
fragment is decoded before comparing. `badgeClass` takes a ring colour, not a state.

---

## 2026-11-09 — Every text through T, one name per thing, copy fixes (`fix/122-texts-i18n`, #122)

**Did** — Antislop D2-03 / C-08 / E / AP-12 / A-18 and CP, plan S8, one commit per block:
- *Texts into `T`, nine languages:* `GameHashesModal` (all Spanish: title, error, empty state, count as `plurals.hashes`, patch link, copy label),
  `AchievementModal` (rarity, author, true ratio, created, recent unlocks, comments, a real load-error sentence in place of "Error 500"),
  `AchievementGrid`'s tooltip (pts, Hardcore, Softcore), the header ("Home", "Go back", "Main navigation", the search button),
  `NoMainHeader`, `PinGameModal` ("Game ID", "Remove"), `GameInfoSubsetSelector` ("Main game"), the heatmap's refresh label, `"pts"` in a dozen places
  (`T.libraryDetail.pointsShort`), "HC"/"SC" (`achievement.hardcoreShort`/`softcoreShort`), "Hardcore"/"Softcore" in a tooltip and a screen-reader line,
  `${n}d` in the streak figures (`rankings.daysShort`), and `DayAchievementsModal`'s "completions" word (it split `T.streak.completions`, which breaks in
  any language whose noun is not first; now `dayModal.completions`). "Menú" / "Close menu" and the ✕ were already done by #121.
- *Raw errors:* `src/utils/apiErrors.ts` (`signupError`, `profileFieldError`, `groupError`): `POST /api/users` (was Spanish sentences),
  `POST /api/updateUserProfile` (English sentences) and the groups routes (`message` in Spanish, now `error` codes; `groupValidation` returns `code`) answer
  codes, and the sign-up form, `EditProfileModal`, `LocationModal`, `useSaveProfileField` (so gender, description and avatar link) and `GroupModal`
  say them in `T`; anything unknown is the generic text, never `data.error`. The two category pages showed the thrown error ("Unknown error", a status)
  and now say `categoryPage.loadError`. Tests per code (route and util) and per form.
- *Dates in the reader's language:* `AchievementGrid`, `AchievementModal` (created, unlocks, comments), `GameInfoComments`, `DayAchievementsModal`,
  `Week`/`PeriodAchievementsModal` (also the week's hint, which printed a raw ISO date) and the heatmap's month names use `formatDate`/`formatDay`
  with `lang`; `GameInfoAchivement` and `AchievementDetailModal` use `formatUnlock`. Numbers: `toLocaleString(lang)` in `AchievementModal`, `MainPageBestPeriod`,
  `CollectionNumbers`, `PublicUserPlatforms`, `PublicUserDuelRow` (its default had none).
- *RA strings with no zone:* `LibraryListRow`, `LibraryDetailMilestones`, `LibraryGameDetail`, `ShowcaseTile` and `StatusGameItem` (×3) moved to `formatDate`. Checked
  first: RA's `LastPlayed`/`DateEarned`/`DateAwarded`/`Submitted`/`DateCreated` are "YYYY-MM-DD HH:MM:SS" in UTC (the fixtures and `docs`/#118 say so; `parseUnlockTime`
  reads them as UTC), `AwardedAt`/`HighestAwardDate` come as ISO with an offset, and Steam, PSN and Xbox send ISO with `Z`. `formatDate` reads every one of those at its
  real moment and shows the day in the reader's zone, which is the right day; `new Date(x)` read the zone-less ones as local, so a day near midnight shifted by the
  viewer's offset (and `GameInfoAchivement` showed the hour shifted too). A date-only string ("2024-01-01") reads as UTC midnight in both, so nothing got worse.
- *One name per thing (CP-05, 07, 11, 13):* see `docs/i18n.md` → Vocabulary. RA is connected, never signed in (keys `userData.connectRA`, `userConfig.disconnectRA`,
  `raLoginModal.connect`, `profileRa.connect`); connect/disconnect, "PlayStation" on buttons, toasts say connected/disconnected in every language; Spanish
  "biblioteca" (no "librería"), "Tu bóveda", "Puntos Vault", "Maestrías", "Correo", "Detalles del juego", "En progreso", "Editora/Desarrolladora" once; "Add to / Remove from
  achievements to get" and its load error; "Not started" in place of the "No achievements" that read as "the game has none" (CP-08).
- *Gender (CP-06):* rank names are abstract nouns in seven languages, `lastAdmin` and `yourRank` (es, pt) and `linkedAs` rephrased; in the same lines Polish "byłeś"/"zarejestrowałeś"/"zdobyłeś",
  Italian "sei passato / iscritto" and French "venu / inscrit" are neutral too.
- *Em dashes (CP-09) and the landing (CP-04):* no em dash in a live string in eight languages (a colon, comma, parentheses or a full stop; "·" in the cards' titles); the landing
  says "on every platform" in nine. CP-14 (five keys left in English in seven languages) and `pinnedGames.error` (CP-12) translated.
- *Test:* `src/translations/copy.test.ts` (no em dash but Russian, one RA name, one "not started", no "librería", no old masculine ranks, no "both accounts").
**Why** — #122: text that broke the rules (literal Spanish/English, raw API sentences), dates and numbers that ignored the reader's language, and one thing under three or four names.
**Decisions** — Codes, not sentences, from the routes; the two sign-up flows share `steamAuth`'s "username taken / closed / too many" texts. Reading a zone-less RA date as UTC is the
rule already in `parseUnlockTime` (#118), so those callers moved. Russian keeps its dash where it is punctuation (copula, apposition) and loses it in the cards, hints and privacy text.
Spanish "desvincular" stays for disconnect (CP-07's own proposal) while "conectar" is the verb for the action.
**Open** — Left out on purpose: CP-03 (115 dead keys ×9, a change of its own that the `Translations` type will force), CP-10 (Xbox in `/rankings/how`: CP says ask the owner),
CP-11's remaining pairs outside the lists above, CP-12 (the shape of every failure toast: only `pinnedGames.error` was reworded), CP-15/16/17/18/19 (low). The "G" after a gamerscore (Xbox's own mark), and the
`AdminPsnToken`/`AdminXboxGame` dates (admin is exempt). The groups' item routes answer codes too, which no client reads. Not checked on a screen in each language: ask for a pass in es, pl and ru, where the most text moved.
**Watch out** — A route that used to answer `message` (groups) now answers `error`. A test title with an apostrophe in a `'…'` string breaks the file (use ’). `tr`-style scripted edits of the
nine files kept the CRLF the working tree has.

---

## 2026-11-09 — Every theme at WCAG AA, and a test that keeps it (`fix/123-theme-contrast`, #123)

**Did** — Antislop V7-01 / T-04 / plan S7, one commit per group of tokens:
- *Error colour:* `--danger` 239 68 68 → 248 113 113 (base, the dark block, Blue): 4.28 → 5.5:1 on the notice tint in dark, dark-green, dark-blue, dark-white, blue.
  The missable badge in `AchievementGrid` (`bg-danger`) takes `text-bg-main`, not white, which a lighter red cannot carry.
- *Accent text on its own tint (pill, pressed icon button, dialog head icon):* light 124 58 237 → 118 55 225, arctic 15 118 110 → 14 112 105, blue 96 125 255 → 115 141 255,
  purple 150 110 250 → 162 126 251, red 236 84 102 → 238 101 117, steam-retro 196 181 80 → 227 210 93 (3.6–4.3 → ≥ 4.58:1). Same hue, only lightness; the dark themes' hovers moved a step to stay lighter than the accent. `THEME_ACCENT` (favicon) follows.
- *Tints:* light-green `--success` and light-blue `--info` 15 118 110 → 15 116 108 (4.46 → 4.58); steam-retro `--danger` 252 165 165 → 254 202 202 (4.32 → 5.41), `--info` → 150 199 253 (4.49 → 4.57), `--softcore` (new in its block) 147 197 253 (3.87 → 5.45).
- *Second text level:* midnight muted 172 203 241 → 158 187 222 (body:muted 1.28 → 1.51), crimson 232 201 192 → 193 167 159 (1.24 → 1.81), steam-retro body 216 222 211 → 230 234 227 (1.20 → 1.36); blue muted 128 142 168 → 131 145 170 (4.46 → 4.63 on tertiary).
- *Streaks on light themes:* `streakInk` mixed 72 % of the tier's hue into the text colour everywhere; new token `--streak-hue` (72 % base, 42 % on the light themes incl. sakura and arctic, 44 % on steam-retro). The tiers' hues and the "coloured by tier" rule are untouched.
- *Test:* `themes.test.ts` runs over all 22 `THEMES` (was 9) with `themeContrast.ts` (WCAG ratio, tint over a ground, oklab mix; its own small test): text and muted on the three grounds, body:muted ≥ 1.3, accent as text and on its 15 % tint, primary button and hover, the four meanings on a card and on their 10 % notice tint, hardcore/softcore on a card, every streak tier's ink on the page, a card and its own 16 % tag. Rules in `docs/design-system.md` → Contrast.
**Why** — #123: the error notice, selected pills, light-theme streaks and three themes' muted text failed AA, and nothing could fail a test.
**Decisions** — All 22 themes stay (owner, canvas 2026-11-07). Where a colour failed I moved the theme's value, never the rule or the tier. Steam Retro's grounds (the old client's header, card, tertiary) and Midnight's cream body text are untouched; its accent, body text, info/danger/softcore moved instead. Used V7's tested values where they existed (danger, steam-retro danger and softcore).
**Open** — Not looked at in a browser: check Steam Retro (brighter gold accent and body text) and the light themes' streak tags (hue share 42 %) on the real screen and in Firefox; the owner may want another look at the steam-retro gold. The audit's colour-budget ideas (info = softcore, one glow, gold token) are not in this issue; steam-retro now has info ≈ softcore. The new base+accent picker is #135.
**Watch out** — A test of a `color-mix` has to replicate it (`mixOklab`): if `streakInk` changes its formula, change that function too. `--streak-hue` is a percentage, the only non-triplet token the test reads.

---

## 2026-11-09 — Every dialog a plain Modal, lazy-loaded (`refactor/121-plain-modals`, #121)

**Did** — Antislop X3 / plan S5, one commit per group (ids are the audit's):
- *`CommonModal` deleted* (its 13 users moved to `Modal`): delete-account (`tone="danger"`, trash icon, hint, footer),
  change-password, edit-profile (username/email), avatar, gender, language, location, hidden games, hide-game
  confirmation, mastered-games order, RA login, admin create/edit user. Heads that were an `<h2>` in the body or a hand-made
  row with its own ✕ are `title` / `hint` / `icon`; Cancel / Save rows are `footer`. `Modal`'s `children` is optional now: a
  confirmation can be only a head and a footer (no empty padded body).
- *Own heads, ✕ and Escape out:* day / week / period achievements (the ✕ was `aria-label="Close"` in English or unnamed),
  `AchievementModal` (a bare `✕` text with no name), `AchievementDetailModal`, forgot password (own Escape on `window`,
  hard-coded "Close", a stray `AnimatePresence`), the game chart's period list (own Escape), AI export, hashes (its Spanish
  title is `T.gameInfoPage.hashesCompatible` now, "Cerrar" gone), `GroupModal` and `AddGameModal` (rebuilt `AnimatePresence`,
  hand head, own Escape; the group form's submit is in the `footer` through `form=`; AddGame's search is sticky in the body),
  showcase picker (own Escape; its way back to the games stays in the body), `AdminPanelModal` (its ✕ and its "Admin panel"
  heading are the Modal's; `AdminPanel` keeps only its sticky toolbar), `DeleteConfirmDialog` (`tone="danger"`, and it no
  longer returns null when closed, so the exit animation plays).
- *Lazy:* the static imports against the rule are `next/dynamic` + `{ loading: () => null }` (`LazyWhenOpened` where the
  modal has an `isOpen`): day/period/week modals in 7 files, `AchievementModal` in 4, `AchievementDetailModal` in 4, RA login in 2,
  AI export, hashes, mastered order, and the admin panel's own three.
- *Guard (`uiGuard.test.ts`):* no `CommonModal`; no `'Escape'` in a file that renders a `<Modal`; no static `import XModal` /
  `XDialog`; no `dynamic()` of a modal without `loading`. `createPortal` and `role="dialog"` already had rules (#120).
- *Tests:* the ones that opened a modal now `await findBy…` (the dynamic import); Escape is fired on `document` (Modal's
  listener); new checks for the danger dialog, AddGame, AI export (a new test file), `AchievementModal`'s named ✕, `Modal` with no children.
**Why** — #121: ~20 dialogs wrapped `Modal` in a second portal, hid its head and drew five different ones, added Escape
listeners that broke "only the top dialog answers", had an unnamed ✕ or were imported statically.
**Decisions** — *The achievement windows keep their hero as content* (icon, title with pin / showcase toggles, description,
stats): it is the content, not a head, and redesigning it is #132; they only take the corner ✕ (`T.cards.close`) in place of
their own. *Data-conditional modals* (`{selected && <DayAchievementsModal …/>}`, in an `AnimatePresence` that did nothing, as
`Modal` has its own) stay conditional: they are lazy by their condition, and giving them an `isOpen` would mean keeping the last
value for the exit animation. *Search and the phone menu* were already plain `Modal placement="top"` (#120): nothing to do.
**Open** — The welcome's `WelcomePageIntroDetail` / `WelcomePagePreferencesDetail` have their own Escape: they are cards
that grow into their detail on the page (not dialogs: no role, no backdrop), left alone. `StatusSortControl` and `useClickAway`
are menus. Some Spanish strings remain in `GameHashesModal`'s body (#122). Not looked at on a real phone or in Firefox: check
the sticky search of "Add games" and the admin panel's sticky toolbar inside the Modal's scrolling body.
**Watch out** — A footer is `flex-wrap justify-end`: a footer with a status line passes one child that is `w-full`
(AddGame) or `mr-auto` (showcase). A test that opens a lazy modal must `await findBy…`; Escape goes to `document`, not `window`.

---

## 2026-11-09 — The slant grammar of identity B v2 (`feat/127-slant-grammar-b2`, #127)

**Did** — Built page 1 of the canvas (boards "SheetB2" and "Piezas", B v2 as the owner confirmed it on 2026-11-07), one
commit per step:
- *Tokens:* `--slant` (-12deg slanted, 0 round) and `--mark` ("/" slanted, "\2022" round) replace the five `--slant-*` and the
  seven `--clip-*`. `ui/shape.ts` is now `SLANT_PLATE` (a plate behind the content leaning on `--slant`: its cut follows the
  angle at any height) and `MARK`; `slantStyle` is gone. `designTokens.test.ts` checks the angle and the mark.
- *What leans:* the primary `Button` (alone: secondary, quiet and danger are upright and fill their box), the chosen pill of
  `SegmentedControl`, `VaultLevelBadge` (`Tag slant`; `size="lg"` in the top bar so it matches the streak) and `StreakTag`,
  and the podium's steps (rankings, its skeleton, the Following teaser). Upright now: `Switch`, the `Select` box, every
  other `Tag` (`GameHeroChip` too), `Figure`'s pressed plate, `ListRow`'s and the tables' accent marks, the header's account link.
- *Data upright:* `ProgressBar` and `DataBar` (its `cut` prop is gone) have square ends slanted, `--bar-radius` round; the
  streak chart's bars and the heatmap's range mark too. The streak strip's break mark keeps the angle (an annotation).
- *Tabs:* one `ui/Tabs`, the mark in front of the tab you are on, no underline (`TabMark`; sizes sm/md/lg, `orientation="rail"`,
  `panels={false}`). Its three drawings are gone: the home's view switch (Framer underline) is `Tabs size="lg"`, the stats rail
  (pill with bar) is `Tabs orientation="rail"`, and `MainPageProfileTabs` (slanted line) is deleted, its four callers on
  `Tabs` (audit A-08: its never-drawn logos went too). The top bar's links, `StatusNavDropdown` and the two filter rows
  (`tabClass`) take `TabMark`; the search bar shows the mark instead of the leaning bar.
- *Facts:* `ui/Facts` joins the facts of a line with the mark in the accent (a screen reader hears a comma). Used by the
  four platforms' game rows, the PSN collection, the trophy cabinet, the profile's last game (PSN, Xbox, Steam), the search
  panel's games, the follow counts and the groups' lines (cards, shelf, album, hero, sortable items, home groups, group feature).
- *Sentence case:* `Kicker` (xs 13 px semibold, sm 13 px bold, md 14 px bold, no tracking), and with it figure labels and card
  titles; the achievement tables' heads (`dataTable.ts`), the rankings' and the guide's heads, `SortableHeader`, the public
  profile's "your profile" tag, `AchievementModal`'s and `ConnectAccounts`' headings.
- *Guard:* no `--slant-*`/`--clip-*`/`slantStyle`; a lean outside `ui/` only through `SLANT_PLATE` or three named drawings;
  no hand-made fact separator (`aria-hidden` `·`, the footer's links excepted); no hand-made tablist (PSN's trophy groups
  excepted, see Open); no `uppercase` (the hash modal's dump-group names excepted). The `kicker` pending list is empty.
- *Catalogue and docs:* `/design` explains the grammar (Shape, Button, Switch, Tabs, Segmented, Figures, bars, Tag, Facts),
  shows Facts and the level and streak as the only leaning tags; `docs/design-system.md` → The slant grammar; CLAUDE.md's
  design-system section; `docs/designs.md` row 2026-11-07; the shape choice's hints in the nine languages.
**Why** — #127: the owner found the site generic; the slant was everywhere at four angles, so it read as noise. B puts it
where it means something (audit §2.3–2.5, plan S6).
**Decisions** — *As drawn:* the progress bar and the week bars upright with square ends (the canvas draws no cut; "nothing
under ~28 px leans"), so horizontal data bars lost their small cuts too. The canvas draws the level and streak chips in the
accent; they keep their tier colours (CLAUDE.md's streak and level rules), only the lean and one height changed. The canvas's
pinned count pill stays a pill. *Points "ya lo trae B" done here:* #128 one tab bar drawing, card titles out of 10 px
uppercase, level/streak/user in the header as one family; #129 the half-slanted toolbar (select and secondary buttons upright),
uppercase labels in the detail and the table head; #130 the podium steps at one angle, uppercase titles, two title styles per
Following card (both label styles are now sentence case); #131 "Cuándo juegas" bars upright, labels out of uppercase; and
#132's "with B only the primary slants" (its footer layout point stays in #132).
**Open** — PSN's trophy-group tabs are still pills (`pillClass`), the guard's one tablist exception: they are filter-like and
not one of the three drawings the issue named; move them to `Tabs` if the owner wants. Many "label · value" pairs (e.g.
"Played · 12 h", group cover footers, #130's one-line group footer) still use a middle dot: they are not lists of facts;
the per-screen issues decide. The cover's "PS4 / 33 de 51 trofeos" line is #128's.
**Watch out** — Screenshots before/after (signed out, `/api/rankings` answered with made-up rows in the browser, no database,
no account): landing, login, `/rankings`, `/rankings/how` at 2560 and 390 px in both designs, kept in the session scratchpad.
A mark on a link or a button is an `aria-hidden` span, never `::before` on the control itself (it would join its name).

---

## 2026-11-08 — Library gaps, their guard rules, and the cursor spotlight gone (`feat/120-library-pieces`, #120)

**Did** — One commit per piece (antislop audit X2 / plan S4; ids are the audit's). Each piece has its test, its
specimen in `/design` (`catalogue.ts`) and its rule in `uiGuard.test.ts`, and one caller migrated:
- *Spotlight removed:* `.spotlight` (CSS), `useSpotlight` and its test, its 23 callers (the class carried
  `position: relative; isolation: isolate`, so each card now says `relative isolate`). The owner turned it down
  on the canvas (audit §3.7, V7); the finished bar keeps the only glow.
- *Tokens (C-16, B-07):* `focus-ring` (`@utility`), `shadow-hairline-t/-b/-b-soft`, `shadow-sunken`,
  `drop-shadow-done`, and the platform colours `ra`, `ra-gold`, `steam`, `steam-dark`, `steam-perfect`, `psn`,
  `psn-dark`, `xbox`, `platinum` (`--color-*`, so `text-steam`, `bg-psn/10`…). The library itself uses them;
  `PlatformLogo` is the first caller outside it.
- *`Kicker` / `kickerClass(tone, size)` and `SectionHead`* (C-04): `SECTION_LABEL` and `StreakSectionHead` are
  gone (welcome previews, `SectionFallback`, the four streak cards, `Shelf`).
- *`Tag`* (B-11): the four Beta tags. *`Avatar`* (B-08): `RankingsPageUser`. *`ListRow` / `LIST_ROW`*: the search
  panel's row promoted (`SearchModalRow` sits on it, `SEARCH_ROW` is gone). *`Figure`* (V6-12): the account page's
  platform cards (`PlatformStat` takes a `tone` now); `StatPill` / `StatCard` are wrappers over it. *`DataBar`*:
  the rankings guide's table. *`Spinner`*: Button's, exported; the admin unlock uses `Button loading`.
  *`ErrorRetry`* (D1-07): the Xbox achievements panel. *`Modal placement="top"`* (C-01): the phone menu is a
  `Modal` now (`T.header.menu`, nine languages, also the hamburger's label).
- *Guard holes (T-05, T-06):* palette classes of every hue, side radii, Framer `variants`, hex literals, hand-made
  pill buttons, notice boxes, `role="dialog"` / `aria-modal`, `createPortal`, and the token strings.
**Why** — #120: the library was walked around (kickers in 95 files, the focus ring ×220, platform hex ×116), the
mechanical cause of "the same thing looks different on every page"; and the owner dropped the spotlight.
**Decisions** — *Looks kept, where copies differed:* `Kicker` has three sizes, not one tracking (one would have
moved most of them): `xs` = the 32× home spelling, `sm` = the catalogue's, `md` = the welcome's at 0.14em (its
copies were 0.12–0.16em). `Tag` tints at 0.14 (0.15 for accent, 0.16 for warning, as the copies most often had).
The hairline is ink 10 % (the 13× table-head value; the 0.08 of the modal footer and tabs moves up 2 %) and ink
5 % for a table row. `shadow-sunken` is the field's (the switch's 0.25 moved to 0.22; the checkbox keeps its own
smaller one). The exported `Spinner` is Button's (current colour), not main-spinner's accent top. *Visible
changes, on purpose:* `ErrorRetry` is a tinted danger box with a quiet button (the issue asked for it on
`Notice` + `Button`; the old one was a red line and a pill); the phone menu takes `Modal`'s surface, head (title
"Menu" in the reader's language) and close, opens at 12 % from the top like the search (it was 15 %), and its rows
no longer stagger in; `Figure`'s card numbers follow the reader's language. The shape of `Tag` and `DataBar` is
#127's: both read today's tokens only. `text-sky-300` (PSN platinum) became the `platinum` token, the same colour.
**Open — the migration, for the next agent (one commit per rule; `npx tsc --noEmit`, lint, `npx jest --ci`
after each).** Each rule is `NEW_RULES.<key>` in `src/components/ui/uiGuard.test.ts`; its regex is the grep, its
list in `src/components/ui/uiGuard.pending.json` is the work. **Migrate a file, take it off its list; the test
fails while a migrated file is still listed. Empty every list, then delete `uiGuard.pending.json` and turn
`newOffenders` back into plain `offenders`** (it takes a third argument, the files that stay on purpose, and tolerates a rule with no list). Never add a file to a list. Look at each screen in both designs
(`/design` → the header's Slanted / Rounded) before and after.
**Points 1–9 are done on `feat/120-library-pieces-2` and 10–13 on `feat/120-library-pieces-3` (2026-11-08), one commit per rule
(10–13: per block); what is left of each is named. `uiGuard.pending.json` now holds only `kicker` (3) and `tag` (5), the
leftovers named in points 1 and 2; the rest of the file's mechanism stays until those two are empty.**
1. DONE `kicker` (86 files → 3): 81 moved to `Kicker` (or `kickerClass()` on a `label`, a link, a `motion.p`, a `const`).
   `Kicker` got the tones `warning` and `inherit` (the colour is the caller's: a tier, a label on a picture). The four
   table heads (`SortableHeader`, `RankingsGuide`, `RankingsGuideTable`, `RankingsPageTable`) and `PublicUserHero`'s "your
   profile" pill (a `rounded-full` chip) are an `allowed` list in the test. The labels of the admin create modal and the profile edit
   modal are `Field` now (sentence case, semibold, no longer capitals); the admin's rows and the "current value" label are `Kicker md`.
   *Left:* `AchievementModal` and `ConnectAccounts` (headings at `text-sm`, 14 px: no `Kicker` size is that big, they are titles,
   #127), `GameHashesModal` (a chip with its own palette hues, the palette rule's).
2. DONE `tag` (30 → 5): 25 moved to `Tag`. `Tag` got a size `xs` (a row's console: `text-[10px]`, medium, `rounded-tag-sm`),
   the tones `gold`, `surface`, `custom` (colours from `style`, a tier's hue) and the platforms (`steam`, `psn`, `xbox` and the
   consoles' `white`, `black`, `sky`), and takes `title` and `style`; `overlay` is `bg-black/40` with the main text (the copies were
   0.35 to 0.45). `psnPlatformChip`/`xboxPlatformChip` are `psnPlatformTone`/`xboxPlatformTone` now (they returned palette and
   hex classes; their tests moved). `GameHeroChip` is a slanted large `Tag`; `VaultLevelBadge` sits on `Tag tone="custom"`.
   *Left:* `AchievementModal` (the comments' pager buttons are not tags), `GameHashesModal` (palette hues),
   `SortableItem` and `StatusGameItem` (RA's console colours are palette strings from `constants/index.ts`: tokens first,
   then a `Tag` tone), `RouteErrorCard` (a monospace digest, not a label). `RarityBadge` and `StreakTag` do not sit on `Tag` yet.
3. DONE `avatar` (18 → 0, one `allowed`): every person's picture is `Avatar`. It got `sizeSm` (the profile pictures that grow
   from `sm`: two CSS variables) and the dot follows the bigger size up to `lg`. `AvatarModal` is `allowed`: it previews the draft
   picture, names it for a screen reader and reacts to it failing (`Avatar`'s picture is decorative and has no `onError`).
   Dots now follow the size (36 px: `sm`, was `xs`; 28 px: `xs`, was `sm`).
4. DONE `figure` (10 → 0): the ten callers use `Figure`; `ui/StatPill.tsx` and its tests are gone (their cases are in
   `Figure.test.tsx`). *Left:* `UserVaultStat` still takes a class `accent` (it is not `StatPill`; its icon and sub line are its own).
5. DONE `dataBar` (13 → 0, seven `allowed`): the portada streak, the weekdays, the weeks, the platform split and the guide's example
   are `DataBar`. `allowed` (with the reason in the test): the podium steps and their skeleton, the Following teaser's podium, the
   heatmap's range mark, the streak chart's bars (they carry a label inside), the catalogue's and the shape preference's specimens.
   `PLATFORM_FILL` uses the platform tokens now and `PLATFORM_COLOR` is its colour for a bar.
6. DONE `spinner` (12 → 0, three `allowed`): the auth forms, the avatar save and the RA link modal use `Button loading`;
   `src/components/main-spinner/` is deleted. The RA link modal's spinner-only box now says "Sign in" (a button with a word).
   `allowed`: `MainHeaderLevel`'s ring and the two refresh icons that turn while they refresh.
7. DONE `pillButton` (15 → 0): the retries are `ErrorRetry` (each platform keeps its texts; a Steam one always shows its
   private-profile hint, PSN's and Xbox's only for `private`), the rankings' "more" and the consoles' "show all" are `Button`, and
   `SectionFallback`'s retry is a `Button`. A visible change on purpose: the retries are a tinted danger box with a quiet button.
8. DONE `notice` (14 → 0): `Notice` got `alert` (announce a warning at once: the RA key notice, the email notices keep their
   `role="alert"`) and `size="sm"` (a line inside a card: the vault fill lines). The reset form's "done" box is a `Notice` too.
9. DONE `dialogRole` (2 → 0) and `portal` (12 → 0, one `allowed`): `SearchModal` is `Modal placement="top"` (`size="lg"`, `flush`,
   `showClose={false}`, no Framer variants, no Escape handler of its own); `Modal` got `flush` (no padding round the body).
   `LayoutModal` was already a `Modal`: its `closest('[role="dialog"]')` is spelled `[role=dialog]`. The seven modals that wrapped
   `Modal` in `createPortal` dropped the wrapper. The four achievement grids use the new `ui/CursorTooltip`. `WelcomeCurtain` is
   `allowed`. `SearchModal` left the `variants` list on its own.
10. DONE `focusRing` (143 → 0): the three classes are `focus-ring` in 143 files (a plain replace; none had `ring-inset` or
   `ring-offset-*` inside the string, so none moved).
11. DONE `hairline` (11 → 0), `sunken` (2 → 0): 0.08, 0.1 → `shadow-hairline-t/-b`, 0.05 and the comments' 0.06 →
   `-b-soft`, the two 0.22 insets → `shadow-sunken` (`MainHeader`, `ProfileField`). The tabs' and search modal's 0.08 moved up 2 %.
12. DONE `hex` (58 → 0, three `allowed`) and `palette` (14 → 0), 70 files. Platform hexes → `steam`, `psn`,
   `xbox`, `steam-perfect`, `ra-gold`, `ra`, `steam-dark`, `psn-dark`; a `ring="#0070d1"` prop → `ring="var(--color-psn)"`; the
   welcome's gradients (`welcomeArt.ts`, `WelcomePageIntroArt`) use `var(--color-…)`. **Tokens added** (`globals.css`, all
   in the exact value the palette class had, as oklch; in the catalogue's Colour section and `docs/design-system.md`):
   `silver`, `silver-light`, `silver-ink`, `gold-ink`, `bronze-ink` (PSN silver, medals), `hardcore-deep`, `offline`,
   `status-playing|want` (+ `-bg`), `status-done-bg`, `redump`/`tosec` (+ `-ink`), `best-period` (+ `-soft`), the 13 consoles
   `console-<name>` (+ `-ink`; NDS and N64 keep `text-warning` / `text-hardcore`), `award-mastered|completed|beaten-hardcore|beaten-softcore`
   (the four hexes of `MasteryMix`), `steam-button`, `steam-slate`, `steam-night`, `steam-sky`, `psn-night`, `psn-light`, `xbox-dark`,
   `art-pink`, `art-cyan`. `sky-300` → `platinum`, `zinc-400` → `silver`. *`allowed` for `hex`* (the reason is in the test): the RA guide
   (a drawing of RetroAchievements' own dark page), `WelcomeCurtain` (its ink on the white badge) and `lib/siteUrl.ts` (`THEME_COLOR`,
   the browser bar, read before a theme exists). *Left:* `GameHashesModal` and `AchievementModal` are still on the `kicker` / `tag`
   lists (their palette hues are tokens now).
13. DONE `sideRadius` (1 → 0): `LibraryShelfCard`'s banner is `rounded-t-card` (1.25 rem, as its card; was 1 rem in the slanted
   design). `variants` (2 → 0, two `allowed`): `AuthPage` swaps its forms on a click and `LibraryGameDetail`'s panels come in when a
   card is opened: both are a click's (CLAUDE.md → Entrances), not a load's.
14. Not in #120, seen on the way: `SURFACE` spelled out by hand (C-05, 38 files) and the hand-drawn icon buttons
   (C-06) have no rule yet.
**Watch out** — A token used only as a utility is inlined by `@theme inline`; the `--color-*` variable is in the CSS only if something reads it with `var(...)` (checked in the build output). There is no script to regenerate the lists, on purpose: they only shrink, by hand. A
rule's text in `catalogue.ts` must not match its own regex (two did, and were reworded). `Avatar`'s `ring` is a
class on purpose (a highlight, like `PresenceDot`'s), the one exception to "className is layout". The phone menu
keeps `router.push` buttons (its tests expect them); making them links is #121's dialog pass.

---

## 2026-11-08 — Shared helpers for dates, RA assets, platforms, types and sessions (`refactor/119-shared-helpers`, #119)

**Did** — One commit per helper (antislop audit X4 / plan S3; ids are the audit's, `docs/audits/antislop-v17/code/`):
- *Secrets (LB-07):* `src/lib/secrets.ts` — `appSecret()`, `hmacHex(payload, key?)`, `sameHex`, `sameText`,
  `cookieFromHeader(header, name)`, `cronRefusal(req)`. `secretBox`, `raKey`, `adminAuth` (its `readCookie` is gone),
  `emailVerification`, `steamLogin` and the three cron routes use them. Every derivation is unchanged:
  `secrets.test.ts` opens values sealed and checks hashes, links, tickets and unlock cookies **made with the code from
  before**, under a fixed `NEXTAUTH_SECRET`.
- *Sessions (AP-01):* `requireSession(unauthorized?)` returns `{ ok, id, user }` (the session's user, server side, with
  `raid`). Every hand-rolled check (the audit counted 39, in 25 route files) uses it, each with **its own 401 body as before** (`{ message: 'No
  autorizado' }` is the default; `{ error: 'Unauthorized' }`, `{ error: 'unauthorized' }` and `{ error: 'unauthorized',
  retryable: false }` are passed where a route answered them). `follows/overview`, `users/search`, `favorites` GET and
  `avatar/[file]` no longer read the session twice; `me/streak` passes the session's user instead of rebuilding it.
  `requireViewerApiKey` and `requireXboxUser` sit on it.
- *`useRetryingRead(url, { parse, keepFor?, attempts? })` (HK-01)* replaces the attempt/timer/`hasFetched` loop in
  `GamesDataContext`, `RecentAchievementsContext`, `RecentlyPlayedGamesContext`, `ActivityHeatmapYearContext` (RA part),
  `useUserRank`, `useUserAwards`, `useAllGamesGlobal`, `useGameProgression`, `usePinnedAchievements`, `useShowcase` and
  `MainPageAbandoned`. Only `useRetryingRead` calls `scheduleRetry` now.
- *Dates (UT-04):* `src/utils/dates.ts` adds `unlockIso`, `utcDay`, `localDay` and `formatDate(s, lang, options?)` next to
  `parseUnlockTime`. `formatDate` moved out of `utils.tsx` and its ten callers pass the reader's language.
- *`src/utils/raAssets.ts` (UT-01, D2-05):* `raImageUrl(path)`, `raBadgeUrl(name)`, `raAvatarUrl(user)` (moved from
  `lib/raProfile`, which reaches RA's client and so could not be imported by components).
- *Types (UT-03, UT-09):* `src/types/game.ts` — `GameSource`, `GameStatus`, `SavedGame`, `GameProgressBase`,
  `GameAchievement` (the core `InsightAchievement` and `CompareAchievement` now extend). `GameSource` and `GameProgressBase` are imported from here (the old re-export in `types/steam.ts` is gone).
- *Platforms (UT-02):* `isGameSource` reads `GAME_SOURCES`; `raGameId(g)` (UT-08) in `gameRef.ts`.
- *Hidden games in SQL (LB-01):* `notHidden(row, user?)` in `src/lib/gameVisibility.ts`.
- *One game's achievements on any platform (HK-05):* `src/utils/gameAchievements.ts` — `fetchGameAchievements(source,
  id, lang)`, `raAchievementList(game)`, `readJson(url)`; `useShowcaseGameChoices` and `useGameInsights` only map.
- *PSN grade labels (UT-07):* no helper: `T.psn` is already keyed by grade, so it is `T.psn[t.type]`.
- *Play-time units (D1-13):* `formatPlaytime(minutes, T.steam, lang)` — its units are `T.steam`'s own keys; all 27
  callers moved (the signature forced it).
- *Upstream fetch (LB-05):* `src/lib/upstreamFetch.ts` — `fetchUpstream(url, { platform, before?, wait429? })`;
  `fetchRA` (pacing, 429 wait) and `fetchSteam` are one line each.
**Why** — #119: each copy had drifted on its own (time zones, resets, error shapes), and the per-platform shells (#125)
need these first.
**Decisions** — API kept to what the real uses need. The 401 bodies were kept per route, as asked ("same responses"),
though no client reads them; unifying them is a one-line change per route later. `T.psn[grade]` instead of a
`trophyGradeLabel`. `raGameId` keeps the library lists' priority (`GameID`, then `ID`). The re-export in `types/steam.ts`
was dropped in the second round.
**Visible changes (drifts fixed, on purpose)** — *Dates:* `formatDate` was fixed to `en-GB`; it now uses the reader's
language, so an English reader sees "Sep 07, 2026" instead of "07 Sept 2026", and a Spanish one "07 sept 2026" (lists,
cards and trophy/achievement tooltips). *Loaders:* the copies disagreed, the hook keeps one behaviour: a new URL, account
(`keepFor`) or sign-out is a new read and drops the old data. So `useUserRank`, `useUserAwards` and the RA year now reset on
sign-out or another RA account (they never did); the RA library and want-to-play now empty when RA is unlinked (they kept
the old list); `useAllGamesGlobal` now asks for want-to-play when RA is linked after the page opened (it never did); a game's
progression shows nothing (skeleton) instead of the previous game while another one loads; `MainPageAbandoned` stops
waiting when the dates answer is malformed (it used to wait forever). `RecentAchievementsContext` is loading while the
session is read, as the other providers are (it said "not loading, nothing" for that moment). A final failure logs
`[useRetryingRead] <url>`; per-attempt logs of pins and the showcase are gone. *Upstream:* a Steam error now carries
`retryAfter` too (nothing reads it).
**Done in the second round (`refactor/119-shared-helpers-2`, one commit per point):** the day keys (every `toISOString()` split/slice
→ `utcDay`, 2 hand-built local ones → `localDay`), `relativeTime`/`formatDay`/`daysBetween`/`unlockSpan` moved to `dates.ts`, 16 platform
`toLocaleDateString` sites and the three calendar-day tooltips → `formatDate`/`formatDay`; ~40 files of RA picture URLs → `raAssets`; the
platform list (`GAME_SOURCES`, 13 sites), names (`PLATFORM_NAME`, 4) and `raGameId` (4 files, 5 sites); `GameSource`/`GameProgressBase`
imports (59 files) and the re-export in `types/steam.ts` is gone; the 7 status aliases → `GameStatus`; the `SavedGame` and
`MainPlatform`/`Platform`/`parseSource` copies; `notHidden` (9 SQL sites, 5 files); `raAchievementList` (9 files); `T.psn[grade]` (7
files); `api/users/[username]` GET on `requireSession`. Things a reader may see: a platform date that cannot be read now shows "—"
instead of "Invalid Date" (`formatDate`), and `formatUnlock` (date and time) is `formatDate` with its options.
**Open — what really is left (same rules: one commit per helper; `npx tsc --noEmit`, lint and `npx jest --ci` after each).**
1. **Dates.** Left on purpose, each differs from the helper:
   - `toLocaleDateString(undefined, …)` / no argument, i.e. the **browser's** locale, not the app's language (`AchievementGrid`,
     `AchievementModal` ×3, `GameInfoComments`, `AdminPsnToken`, `AdminXboxGame`): moving them to `formatDate(s, lang)` changes
     what the reader sees. Do it only if the owner agrees the app's language should win there.
   - `'default'` locale on calendar days (`DayAchievementsModal`, `PeriodAchievementsModal`, `WeekAchievementsModal`): same reason.
   - RA strings that may carry no zone and are read by `new Date(x)` as **local** time (`LibraryListRow`, `LibraryDetailMilestones`,
     `LibraryGameDetail:112` `completedAt`, `ShowcaseTile`, `StatusGameItem` ×3 on RA's `AwardedAt` and `lastPlayed`): `formatDate` would read them as UTC. Check what each really holds, and fix as a
     bug if they are zone-less (a day near midnight shifts), not as a refactor.
   - `formatUnlockDate` (`gameCompare.ts`) answers `null` for "no date" (the caller shows "earned, no date"), `formatDate` answers
     "—"; `lastPlayedAgo` (`libraryShelves.ts`) counts calendar days with `numeric: 'auto'`, `relativeTime` uses short units. Not the
     same thing, so both stay. `VaultWeeksChart` formats a UTC day (`timeZone: 'UTC'`), `formatDay` reads local.
   - `raIso` (`vaultScoreInputs.ts`): do not touch (stored unlock data). `unlockTime` in `activityInsights.ts` is already on `parseUnlockTime`.
2. **RA URLs.** Left: `AuthCollagePanel` and `LandingBento` (constant lists of `media.retroachievements.org/Images/…` pictures, not
   built from a path); links to RA **pages** (`/user/…`, `/game/…`, `/settings`); the image proxy's host list. Where the field was
   unguarded in an `<Image src>` the call is `raImageUrl(x)!` (its JSX is already inside a `x ? … : …` / `x && …` guard).
3. **Platforms.** `PLATFORM_STEPS` (Xbox out on purpose), `aiExport.ts` ("PlayStation Network"), `AdminLinkedAccounts.tsx` ("PSN") and
   `VaultPlatformSplit`'s short names ("RA", "PSN") stay. The want-to-play reads that put `ID` before `GameID` (`library.ts:60`,
   `gameCandidates.ts:87`, `useAllGamesGlobal`) stay as they are (opposite priority to `raGameId`); the OG card
   (`user/[username]/opengraph-image.tsx`) keeps its own three-platform list (no Xbox) and takes only the names.
4. **Types.** DONE in #125 (2026-11-11, `fromRa…fromXbox` now build on the per-item compare mappers; the `*CompareList` stay, they only sort and map). Was not mechanical (UT-09/UT-10, better in #125): merging the `fromRa…fromXbox` and `*CompareList` mappers.
   *Traps:* RA's date is `DateEarnedHardcore ?? DateEarned` in insights but `||` in compare (an empty string differs), compare
   sorts RA by `DisplayOrder` and insights do not.
5. **Sessions, left on purpose:** `groups/[id]` GET and `rankings` GET read an optional session (signed out is allowed);
   `perfectGamesOrder` GET and `showcase` GET read the **viewer's** admin flag after `dataOwner(req)` named someone else.
6. **`notHidden` — kept by hand:** the overview's four favourites (literal source, id from JSON), its `"hiddenGames"` list, and the
   `JOIN hidden_games` in `follows/playing`.
7. DONE in #125 (2026-11-11, `usePlatformRead`: no retry loop added, one fetch per url as before, so Xbox makes the same calls). Was: optional, judgement needed: `usePsnSummary`, `useXboxSummary`, `useSteamProfile`, `usePsnTrophies`, `useXboxAchievements` keep a
   `hasFetched` ref with no background retry; `useRetryingRead` could replace them only if retrying their platforms is wanted
   (Xbox has a 150-calls-an-hour budget: ask first). Not touched.
**Watch out** — Never change a key derivation in `secretBox`, `raKey`, `adminAuth`, `emailVerification` or `steamLogin`:
`secrets.test.ts` fails, and so would every sealed key and link in production. `useRetryingRead`'s `parse` must be made
once (module level): a new function per render starts a new read every render. A route test that mocks `@/lib/apiAuth`
whole must give `requireSession` a `user`, or use `jest.requireActual` for it.

---

## 2026-11-08 — Probable bugs from the antislop audit, checked and fixed (`fix/118-audit-bugs`, #118)

**Did** — Each line of #118 was checked in the current code first; one commit per point (ids are the audit's, in
`docs/audits/antislop-v17/`). Fixed, with a test that fails without the fix where it is logic: E-06 `PlatformMark` draws
`PlatformLogo` (Xbox no longer gets PlayStation's mark); CP-02 `passwordReset.saveFailed` (and `registerForm.errorCreating`
reworded) in 9 languages; CP-01 the friends page copy (showcase not pinned achievements, followers are yours alone, the
public card) and `updated`; UT-04 `parseUnlockTime` (`src/utils/dates.ts`) is the one reader of the platforms' zone-less
unlock dates, which are UTC, and every `.replace(' ', 'T')` that read them as local now goes through it (`getBestWeek` also
counts weeks in UTC now, as the key it builds already was); AP-17 `steam/activity` and `steam/unlockYear` pass through
`visibleGamesForUser`; D1-10 Steam's rarest-earned links use `gameHref(..., subject)`; AP-02 admin unlink clears
the user cache for all four platforms; C-13 welcome phone bar is `flex` with a `flex-1` segment per step; D2-06 one
`raTypeTag` in `ui/dataTable.ts` for the four RA type tags (`win_condition` reads "Win" everywhere); D2-10 the status
skeleton reads `STATUS_GRID_COLS` (moved to `status-grid-control/statusGridCols.ts`); UT-10 `perfectDates` takes a PSN
date only for a completed game; E-15 `AuthPage` mounts the forms in the layout in use only (`useMediaQuery`; until the
browser can say, both hold it, as the server printed them); AP-06 the design tokens moved from `:root, [data-theme]` to
`:root`; V1-12 "/" opens search empty; V4-02 the `Switch` knob is `bg-bg-main` when on; V4-01 `ProfileField` names a
children-only value through its text; V3-08/V5-18/V4-03 `VaultLevelBadge compact="phone"` (one badge, tier dropped below
`sm`; podium and the account's level row); V5-16 `REGISTER_HREF` (`utils/authLinks.ts`) on every create-account link;
V2-09 `useGameInfo` exposes `missing` (RA 404) → `notFound()`, a real failure shows a sentence (`gameInfoPage.loadError`)
and `Button`, and `raUnavailable` answers RA's 404/422 with a 404 so it is not retried; V7 `ThemeContext` writes the theme
only once the account's or a pick is known (or the session is authenticated); V3-15 the public rankings guide names no Xbox
(intro text in 9 languages; the example row only for who `useXboxEnabled`); B-05 `platformStat` (loading figure, `—` only for
an absent value) on the four platform cards and the Xbox profile's play time; HK-09 pins, the perfect-games order and the home's
groups show `SectionFallback` (error + retry) instead of an empty list, `saveOrder` rolls back, reads log; AP-10 hashes and
subsets answer `raUnavailable`, achievement detail no longer swallows a half and so never caches a pair with a hole,
`getGamesLastPlayed` logs; B-02 the add-game modal says when the id lookup fails.
**Why** — #118: ~30 probable bugs found while reading the code and the screenshots, none fixed.
**Decisions** — RA's dates are UTC (every other reader already appended `Z`; `activityInsights` says "every platform
alike"), so the local readers were the bugs. Type-to-search stays (owner, 2026-11-07); only "/" is special. Steam's rarest
stays on the viewed profile like PSN and Xbox, the three components are not merged (#125). A page does not shrink: the pins
and groups error states keep their section. The Xbox mark and Venom switch fixes keep every colour. E-15's SSR is unchanged
(both layouts still render on the server).
**Did, second part (`fix/118-audit-bugs-2`, another agent, reasoned from code and tests; no OpenXBL call, no database)** —
*Level ring at 99 %:* `fillProgress` leaves Xbox out of the ring's count, but `fillComplete` waited for Xbox to leave
`reading`, which a refused Xbox read (OpenXBL's hourly quota, `busy`) never did; every other platform read, the ring sat at its
99 cap until the page's 30 passes ran out, and again on every load. `refreshSource` now settles Xbox as `estimated` (with the
busy reason) whenever its read stops, list included. *Xbox "game not found" (V2):* not a dead id (1480659447 is Minecraft:
Xbox 360 Edition, the twin `foldTwinTitles` keeps) nor the quota: the page called `notFound()` while `useXboxEnabled` was still
false because the session had not been read, so **every full load of `/xboxGame/<id>` was the not-found screen, admins
included** (a client navigation worked). It now holds the skeleton while the session loads (PSN and Steam game pages too, which
flashed "not connected"), and a failed library read shows `T.xbox.gamesError` + the error's own line + retry instead of a 404.
*LB-02:* `totalPoints` is `vaultTotals([id], canUseXbox(admin))`, the header's total; no formula number changed, no
`RULES_VERSION` bump.
**Open** — `vaultMe`'s daily and provisional queries still skip `LINKED_ACCOUNT` (LB-02's second half; rows
of an unlinked account are deleted by the next pass anyway). PSN's game page still 404s when its library read fails (Xbox's
fix not copied). A page whose fill stops (failed POST, 30 passes) keeps its last ring until the next load. Check on the
preview: a full load of an Xbox game page as an admin, and the header ring with Xbox linked. Not done, the owner has not decided: V1-01 ("Ratio
hardcore 285 %": RetroRatio or the hardcore share; the avatar ring reads it too). Not done, the owner declined: V5-09 (cookie
notice on phones stays, 2026-11-07). Unverified without an RA key: what RA answers for a game that does not exist (V2-09 handles
a thrown 404/422 and an object without `ID`). The vault guide still says "gamerscore" as one of the native values
(not a platform name); V4-23's state words beside the four switches are not added. `getGamesLastPlayed` still answers
`null` per failed game (only logged now).
**Watch out** — The shape tokens must stay out of `[data-theme]` blocks (a test fails otherwise). `raUnavailable` now
answers 404 for RA's 404/422: a client that retried that on a 503 no longer will. `withCache`'s validator throws on a
failed pair in `getAchievementDetail`, so one failing half is a 503 for the modal. `migrations/045_steam_playtime.sql`
is in pre since 2026-11-07, not in production (`docs/releases.md`).

---

## 2026-11-07 — Steam last-played for everyone, not only the key's owner (`fix/113-steam-last-played`, #113)

**Did** — One "last played" for Steam, `lastPlayedOf` (`src/utils/steamMappers.ts`): Steam's `rtime_last_played` when it
comes (only the API key's owner), else the newest of the game's last kept unlock (`steam_unlocks`), the last rise in its
hours (new `steam_playtime`, `migrations/045_steam_playtime.sql`) and `playtime_2weeks > 0` / the game in
`GetRecentlyPlayedGames`. `withLastPlayed` (`src/lib/steamProgress.ts`) adds `last_played_at` inside `loadOwnedGames` and
the score refresh's owned read, and records the hours. Readers moved onto it: `lastPlayedGames`, `toSteamGameProgress` (so
the library, recently played, the friend banner and every `lastPlayed` sort), `loadActivityAchievements` (activity, the
year, the streak, the Following and home Friends data), `/api/steam/recentlyPlayed` (the recent list now counts every game
in it, not only the ones the owned list lacks). `progressCacheKey` is keyed by minutes (`steamProgress3:`), `progressTtl` is
one hour for games with minutes in the last two weeks. `scoreRefresh`'s Steam `changeKey` is
`playtime_forever:rtime_last_played`. Unlinking deletes the kept hours too; `/privacy` says so in all nine languages.
Cache keys bumped: `steamOwnedRaw:v2:`, `steamOwned3:`, `steamRecent:v3:` (and `scripts/demo-rankings.mjs` seeds the new
ones). Tests with an account Steam does not date in every touched file.
**Why** — Steam's `GetOwnedGames` sends `rtime_last_played` only for the key's owner (measured 2026-11-03), so for everyone
else recently played, recent achievements, the counters, the streak and the friends' cards were empty, and their Steam games
were scored once and never read again (`changeKey` `''` on both sides).
**Decisions** — Dates per signal: a kept unlock is exact; a rise in hours is dated at the read that saw it when Steam counts
minutes in the last two weeks, else two weeks before that read (it cannot be later); a first sight is undated; two-week
minutes alone are `now − 14 days`, the start of the window, so a date is never later than the truth (a game played
yesterday may read "two weeks ago" until a rise or an unlock dates it). None of them reaches the streak, heatmap or counters
as a day: those count unlocks with their own dates; a date only picks which games are read. The derived date is not in the
score `changeKey`: its two-week part moves every read, its unlock part is written by the refresh's own read, and a rise in
hours already moves the minutes. The new key differs from every stored one, so each Steam game is read once more on the next
refresh (what a `RULES_VERSION` bump does). The score refresh also records hours, so the daily cron dates the games of
someone who stays away to about a day. `TWO_WEEKS_S` lives in the mappers and is reused.
**Also checked (PSN, RA, read from code and docs, no calls):** neither depends on whose credential reads. PSN reads every
profile as the app's one account anyway: `getUserTitles` gives `lastUpdatedDateTime` per trophy set and
`getUserPlayedGames` `lastPlayedDateTime`, both governed by the target's own privacy settings (`psnClient.ts`, 331/390); the
owner's measurement on #113 (39/39, 50/50, 2/2 on other accounts) agrees. RA keys are not scoped to their owner (a valid key
reads any public user, `docs/accounts.md` → RA sign-up), and the score's change key is `MostRecentAwardedDate`, not a
last-played field. Xbox, measured on #113, is fine too. Steam is the only one.
**Open** — **Apply `migrations/045_steam_playtime.sql`** to pre, then production when it reaches `main` (owner). Until then
every owned-list read logs the missing table and games with no achievements played more than two weeks ago stay undated;
nothing fails. Check on the preview with an ordinary account (not the key's owner): recently played, the counters, the
streak, a Steam-only friend's card. No `friends.ts` test was added: it reads `lastPlayed`, which is now filled upstream.
**Watch out** — Never read `rtime_last_played` directly: go through `lastPlayedOf`. The first owned read after the
migration only records hours (no dates); dates from hours start with the next rise.

---

## 2026-11-07 — CLAUDE.md slimmed to its rules, the old worklog archived (`docs/124-slim-claude-md`, #124)

**Did** — `CLAUDE.md` from 1,495 lines / 111 KB to about 565 / 38 KB: the rules every task obeys, one line each, with
an area table on top. What left it went, whole and with its reasons, to new docs: `accounts.md` (registration, RA and
Steam sign-up, sessions, email, admin), `platforms/` (`ra`, `steam`, `psn`, `xbox`, and the failure table in its
`README.md`), `performance.md` (performance rules + data loading), `social.md` (presence, Vault Points and rankings,
follows, showcase), `library.md` (synced preferences, consoles, hidden games, completion dates), `welcome.md`,
`i18n.md`, `releases.md` (milestones, release gates, environments, a migrations table) and `roadmap.md`; the design
details were appended to `design-system.md` → The rules in full. Worklog entries older than v1.7.0 (132) moved to
`archive/worklog-2026-09-to-11.md`. Finished plans moved to `archive/` (`welcome-plan`, `welcome-look-plan`,
`xbox-integration-plan`, `ui-polish-roadmap`, `ui-polish-v2-plan`) with a dated note; links to them updated.
`docs/README.md` rewritten (every doc listed); README's "two daily crons" is "daily crons" (there are three).
**Why** — Antislop audit #77 (MS-01, MS-02, MS-04, MS-06, plan S9): every session read ~28k tokens of rules mixed with
history, and the file contradicted itself.
**Decisions** — The contradictions, each checked against the code: Xbox's score pace is 2 games a pass
(`PACE.xbox.perPass`, #87), not 5; streaks are coloured by tier everywhere (the hero uses `streakTier` too), the
"accent, amber only in the hero" line is gone; `showcaseFromUnlock` was already deleted by #117; the "Spanish UI text"
line was already replaced by "every text through `T`"; new strings go in every file under `src/translations/`, not
`en.ts` + `es.ts`; pure transforms go in a topic file under `src/utils/`, not `utils.tsx`; hooks load on first reader,
`hasFetched` is legacy; toggles are `Switch` / `ToggleButton`, never a hand-made `role="switch"`; 1.5.0/1.6.0 are
history in `releases.md`, not "current on develop"; the component library is built (roadmap and plan updated); Xbox's
call cost is one figure (~4 calls a new user: gamertag search, library, play time, first game's achievements); one
Next.js block at the end, the generator's own text (`##` heading). Kept verbatim: the owner's rules (Git, the antislop
section, toasts, state and effects, testing, documentation). Above the ~370-line proposal because Git and the antislop
section stayed whole; the size that matters (tokens) is about a third.
**Open** — The owner reviews the new `CLAUDE.md` before merging (the issue says so). `migrations/README.md` (MS-11)
not made: the table is in `releases.md`, with `—` where no date was written down.
**Watch out** — A rule that changes now goes in its area doc, and in `CLAUDE.md` only when every task must obey it.
Archive the worklog again at the next release.

---

## 2026-11-07 — Dead code out (`refactor/117-dead-code`, #117)

**Did** — Deleted what nothing reads, each checked by grep first (antislop audit #77, plan S1): the old home cards
(`MainPageMastery`, `MainPagePerfectGames`, `MainPageGamesList` and their pieces), `GamesPlayedPieChart`, `MainStart`,
`ragamesidpool.ts`, `CATEGORIES`, `getGamesInfo`, `getWantGames`, `groupByDay`, `groupByConsole`, `calcStreak`, the
`calcAllStreaks` re-export, `showcaseFromUnlock`, `withAchievementCounts`, `GET /api/follows`, `modalOverlay`/`modalContent`,
`isLimited`, `FadeImage.placeholderClassName`, `IconButton`'s `accent` tone, the home's unreachable "not linked" profile
branches (and their three `rounded-3xl` guard exceptions), 39 light-theme rules for palette classes nobody uses,
`--accent-muted` (equal to `--accent` in every theme), `commit_all.tmp.sh`,
`tailwind.config.ts`, `tasks/`, `public/media/3DSa.png`; un-exported four `lib` functions used only in their file.
Then 121 translation keys no component reads, in all nine languages (~1,160 lines). About 3,200 lines in all.
**Decisions** — Kept what the audit marked as plausible or owned by a later issue: `GAME_SOURCES` (#119 uses it),
`Tabs.size` (#120 may need the small tabs), `Notice.title/action`, `StreakTag lg`, `rarityTone` (its test), the shape-token
move of AP-07 (a visible change, with #118), the DARK block (it restates the base, but
`themeGroups.test.ts` checks every theme is named in `globals.css`). No test for unread keys: dynamic access (`T.libraryLayout.shelves[id].hint`)
fools a grep, so it would fail on keys that are read. The keys were found by a script and then checked by eye.
**Watch out** — `Key` on unlocks is now set by the mappers and read by nothing (only `showcaseFromUnlock` read it); left
in place, as dropping it changes cached shapes. CLAUDE.md lost its line about it.

---

## 2026-11-07 — CI on every pull request (`ci/116-pr-checks`)

**Did** — `.github/workflows/ci.yml`: one job, `checks`, on PRs into `develop` and `main`: `npm ci`, `tsc --noEmit`,
`npm run lint`, `jest --ci`, `npm run build`, Node 24, npm cache, older runs of the same PR cancelled. CLAUDE.md → Git says so.
**Why** — #116, plan S0 of the antislop audit (#77): the guard tests only held when someone ran them by hand.
**Decisions** — No env vars or secrets: a clean checkout of `develop` with no `.env.local` passed all four on 2026-11-07
(855 suites, 5,569 tests; the build with every route). One job, not four, so `npm ci` runs once. Node 24 as Vercel's default
(`.tool-versions` is ivm's `ivm-node`, which `setup-node` does not read).
**Open** — After the first green run, add `checks` as required to the `develop` and `main` rulesets (GitHub settings, the owner).
**Watch out** — Testing the build from a git worktree with `node_modules` as a junction fails: Turbopack refuses files
outside the project root. Give a worktree its own `npm ci`.

---

## 2026-11-07 — Antislop canvas v2: page 1, identity from zero (`chore/77-antislop-pass`, #126)

**Did** — New design canvas (https://claude.ai/artifact/SZB3BhCYKkXabJMA75fz8D), as `docs/audits/antislop-canvas-v2-brief.md`
asks. Page 1 only: the owner's real crops, Hoy redrawn from today's tokens, and three identity directions (A El escudo,
B El título, C La vitrina) on the same pieces, each switchable slanted/round and Dark/Venom. Row in `docs/designs.md`.
**Why** — The owner wants identity, per-screen improvements, themes and the landing proposed again, one page at a time.
**Decisions** — Asked first (2026-11-07): both designs stay; the app takes only the logo and its colour from the MGS2
landing; three directions; the problem is "generic / AI-made" and "not recognisable", not the slant. So every direction
shared an antislop base and differed in where the signature came from (logo shape, type, game art). Rejected, see Round 2.
**Round 2** — The owner rejected the three directions: identity here means how the slant the site already has is
applied (one angle, only big gestures and the player's own marks, never data, the "/" as signature, a dot in round), not new
brand devices. They chose the old canvas's B (B v2); its `Piezas`, `SheetHoy` and `SheetB2` were brought over unchanged but
for the image ids, and A/B/C removed.
**Round 3** — B v2 confirmed after the owner asked why only some pieces slant. Page 2 started with the Home: the
old `MejHome` points re-checked against `visual/V1.md`, 14 now (month names in the browser's locale added), the ones B
already brings marked "ya lo trae B"; V1-03's cuts left out, as the owner rejected cuts.
**Round 4** — Home points approved but 10 (type-to-search is intended; only "/" typed into the box is the bug) and 14
(drawn as `Mej14`). The owner asked to cover the cover layout and the per-platform profile tabs too: `MejPortada` (12) and
`MejPlataformas` (8). Portada's point 3 (hero says AC II, the list starts with Fallout 4) must be checked in code first.
**Round 5** — Home review closed: what not to touch is in the report's §3.7 (one surface level declined, the heatmap's
entrance stays, the cover's hero by design, platform colours stay); the "99 %" ring is the level loader getting stuck.
**Round 6** — Page 2 finished: every remaining screen in one go at the owner's request (game page, /allGames, groups,
rankings, streak, dialogs). Points the owner already declined elsewhere were not proposed again (colours per platform,
boxes, shrinking, cuts). Library views came from the owner's own production captures (browser bar cropped off).
**Round 7** — Pages 3 (themes: base + accent, named eight kept, no removals) and 4 (landing: chosen screen, Fondo/Franja
page, "Qué es" redone, phone) drawn; /allGames rework proposed as the library with a "Todos" status; streak calendar widened.
**Round 8** — Landing approved with "Fondo". Last screens drawn while the owner was away: sign-in and sign-up (+ reset,
signed-out 404), the public pages and the phone. Welcome left alone; app 404 kept.
**Round 9** — Last three boards reviewed. Sign-in: all agreed, 4 (bigger covers at 2560) to try and revert if disliked.
Public pages: the owner asked whether the signed-out profile card is needed; kept (it is what a shared link and its
preview show), all nine points agreed. Phone: all agreed but 11 (cookie notice stays); 7 left to the agent: the profile
folded to one line ("Ver perfil" opens it), not moved below the games. The owner leaves phone details to the agent's
judgement. The cursor spotlight (`.spotlight`, `useSpotlight`, 26 files): the owner asked; dropped (owner,
2026-11-07; as the audit's V5/V7 said): the finished bar keeps the only glow, the links inside a card keep their own hover. The canvas is complete.
**Issues** — Opened from the canvas, 2026-11-07: #127–#136 (list and order in the report's §3.6); comments on #118
(cookie sheet stays), #120 (spotlight goes) and #126 (the result).
**Next** — #116 CI, then the plan's order (#117, #113 + #118, #119, #120, #121/#123/#122, #125, #127–#135, #115, #136).
**Open** — Captures: the Playwright MCP profile was locked by another process this session; a fresh `playwright-cli`
profile is signed out.
**Watch out** — Captures of the account page or anything over it show the owner's email (sharp, or readable behind a
dialog's blur): cover it in the image before uploading (System.Drawing in PowerShell works here; Python has no PIL).
**Open (old)** — Pages 2 (improvements per screen, from `MejHome.dc.html`), 3 (themes from
zero) and 4 (landing: screen 1 v2 kept, a second variant with Landing v2's band, and the "qué es" sections redone).
**Watch out** — The canvas sources live in the scratchpad of that session; read them back from the artifact (`read`
with `path`) before editing in a new one.

---

## 2026-11-06 — Antislop: the owner's answers, v2 of the canvas, lessons in CLAUDE.md (`chore/77-antislop-pass`)

**Did** — CLAUDE.md gained "The antislop audit (#77)": where the report is, the issue order, the owner's
decisions and the mistakes not to repeat. The report's §3.6 places #113–#115 in the plan and §3.7 records the
answers. Canvas v2 (B v2, Temas v2, Landing v2 desktop and phone); `docs/designs.md` updated.
**Why** — the owner wants every later agent to know the audit and not repeat its mistakes.
**Decisions** — identity B, with the slant on the player's own marks; the page-by-page cuts rejected (they took
the personality away); purple stays; the landing is concept 2 made functional. #114 goes inside #115's sweep;
#115 after the shells and the per-screen work; #113 with the bugs.
**Open** — the owner's verdict on v2: dark/light accents (white/black or violet), B v2, the landing. The cuts
are under debate: none is built without a yes, one by one.

---
## 2026-11-06 — Antislop audit: code, visuals, identity (`chore/77-antislop-pass`, #77)

**Did** — The deepest audit so far, report only: `docs/audits/antislop-v17.md` (synthesis: cross-cutting code
patterns, probable bugs, owner questions, visuals screen by screen, why slanted feels off, round, three identity
directions, cut proposals, the plan) with 20 auditor reports as appendices in `docs/audits/antislop-v17/` (each with a
per-file coverage table). Every file in `src/` read, 853 test files, everything outside `src/`; 391 screenshots
(git-ignored under `.audit/`). Issue #77 updated with the owner's wider scope and a coverage manifest. `.audit/`
added to `.gitignore`. Nothing in the app changed.
**Why** — The owner felt a loss of control over a largely AI-built site and wanted code a human can maintain, an
identity of its own, simplicity, and a deeper component library.
**Decisions** — antislop in "after" (audit) mode. Every screen in one theme plus a theme sample (owner); then the
per-theme visual review was cut as not worth its cost (owner, 2026-11-06), so themes are judged from tokens.
Mechanical auditing moved from Opus to Sonnet after the first rounds burned the five-hour limit (owner).
**Open** — The owner's decisions (report 3.1), then a design canvas for the identity directions A/B/C and the MGS2-
style landing, then issues for S0–S9, the per-platform shells and the screens. Nothing is fixed yet, the ~30 probable
bugs included.
**Watch out** — Signed-in screenshots take the **account's** synced shape, home layout and theme, not what a script
puts in `localStorage`: the first round shots were all slanted Venom. Re-take by intercepting `/api/preferences` and
`/api/me/bootstrap` in Playwright (and block their writes), as `.audit/shots/app2/` was. Signed out, `ThemeContext`
overwrites the stored theme with dark. Agents left on the default model inherit Opus: pass `model` for mechanical work.

---
## 2026-11-02 — Second pass: caches and moving inside the app (`perf/101-bff-by-domains`, #101)

**Did** — Measured client navigation (the first pass measured full loads only): coming back to the home asked
12 reads again. `cachedJson(..., { sameForEveryone })` for game-only answers; the home's RA and PSN 60 days
from the year (`getActivityHeatmap` and its hook removed); `raArtStore` (RA pictures in localStorage, `/privacy`
in nine languages); `lastAnswers` (paint the last answer on return, read again) in rank, awards, last game,
groups, a group, perfect order, pins and Following; `dueInThisTab` for the RA profile refresh and the arrival beat.
**Why** — The user asked for a deeper second analysis of caching and repeated reads.
**Decisions** — The user wants platforms as fresh as possible (see a game change at once, and faster later):
no client TTL on platform data, only paint-then-read; Steam keeps its own 60 days (its year is 30 min). Own data
got the same (not a TTL) because its writers are spread over many hooks: a forgotten invalidation would show
old data after an edit. `fill` left alone: its POST is the work, a GET would not save a request.
**Open** — A faster platform refresh as its own issue (the user's wish; costs each platform's budget); its text is
ready but `gh issue create` was refused by the permission check, so the user opens it. Done later the same day:
browse (want to play), Steam's feeds and every game page's pins paint their last answer (keyed by platform account
too: Steam's unlink test caught a link painting the old account); RA unlocks drop four unread fields (year 755 → 577 KB).
Left: `getGamesLastPlayed` in the home's abandoned card (its ids come from data loaded first, so painting gains
nothing); PSN's year repeats each game's icon URL per trophy (101 of 166 KB): a per-game table would cut it, but
changes the shape.
**Watch out** — `Vary: Cookie` stays on anything per user or refreshed by cookie; next-auth rewrites the session
cookie on every read, so only `sameForEveryone` answers really reach the browser cache.

---
## 2026-11-02 — Pages load only what they show: the BFF by domains (`perf/101-bff-by-domains`, #101)

**Did** — `useAuthSession` (next-auth's `update()` flipped `status` and re-ran every "signed in" effect: the
second wave on every page); `RaUserRefresher` only updates when RA's profile moved. The header's streak from
`GET /api/me/streak` (`lib/meStreak.ts`, the RA and Steam years moved to `lib/raYear`, `lib/steamUnlockYear`).
Every global data provider loads on its first reader (`request()`, `{ passive: true }`). `GET /api/me/bootstrap`
(preferences, hidden games, Vault Points; `lib/meBootstrap`, `lib/vaultMe`, `lib/bootstrapParts`). The home mounts
pins, groups and browse when idle (`useWhenIdle`). `GET /api/follows/cards` (`lib/friendCards.ts`) for both
Following lists. `scripts/measure-api-calls.js`. Rules in `CLAUDE.md` → Data loading; results in the v1.7 audit.
**Why** — #86 measured ~25 shared calls and ~1.3 MB on routes that show little (Rankings, Groups), 55 on Following.
Measured after (same environment, warm): Rankings 26 → 7 calls, 1,258 → 14 KB; Following 55 → 10; game pages
25–33 → 6–12; home 42 → 35 (its bytes stay: it draws the year and the libraries).
**Decisions** — The user asked for everything in one PR, commits per step. No `overview` per platform: the
home's profile column and overview panel compute from the whole library, so it would add requests (told the
user). `follows/cards` calls the profile routes' own handlers in-process instead of copying `dataOwner`, keys,
private checks and caches: parity by construction. The streak takes the browser's unticked consoles as
`?hidden=` (the account copy lags 800 ms). Bootstrap is DB-only so no platform can hold up start-up data.
Home sections are prefetched when idle, not on open (the user's choice: tabs stay instant).
**Open** — Injected failures/429s, a cold server cache, RA-only and single-platform accounts (the audit's
"Still to measure"). The public profile route was not measured. A daily-count DTO for the home's heatmap and
charts would be the next cut in bytes. Watch `follows/cards` duration on Vercel (ten people in one call).
**Watch out** — A new provider in `MainProviders` must load on first read, never at mount; read `status` through
`useAuthSession`. Measuring on two ports: each has its own browser cache, which moved `getGameData` between runs.

---
## 2026-11-02 — Release v1.7.0 to production (`chore/merge-main-into-develop-3`)

**Did** — Applied `migrations/043_ra_key_sealed.sql` and `044_admin_totp.sql` to production (checked first:
neither was there; checked after: `users.raid_hash`, its unique index and `admin_totp` exist). Merged `main` into
`develop` (no file changes, it only records the link) and bumped to 1.7.0 for the `develop` → `main` PR (62 commits,
#46–#109).
**Why** — The user asked to ship what `develop` holds. Without 043/044 in production, linking RA and the admin
unlock would answer 500 the moment the code is live.
**Decisions** — Minor bump: new pages, the component library and the two designs. No new environment variable
(compared the `process.env` reads of both branches); Next went from 16.3 to 16.4.
**Open** — After the merge to `main`: check `www.cheevovault.com`, and the admin panel's first unlock enrols a
second factor (the admin needs an authenticator app). Vercel WAF rules (audit v1.7) are the user's.
**Watch out** — Merge this PR with **"Create a merge commit"**, never squash: a squash drops the link to `main`.

---

Older entries (2026-09 to the v1.7.0 release): `archive/worklog-2026-09-to-11.md`.
