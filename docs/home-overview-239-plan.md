# Home overview: four figures, the heatmap by width, the pills hover, a lost session (#239)

The plan the design process asks for: the brief approved by the owner on 2026-12-17 (also on issue #239).

## The brief

Self-contained: whoever builds this needs nothing else. Repo rules: `CLAUDE.md` (read it). Spec and design are the `## Spec` and `## Design` comments above; canvas (v1, approved 2026-12-17): https://claude.ai/artifact/NSRsoj3B8m7eg6hsq78bYi (pills: **C**, heatmap: **C**).

### Goal
The top of the home: four figures on every platform's profile card, no "Stats and Activity" title, a heatmap whose cell comes from the card's width (never its height or the home layout), a period-pill hover that lights the slant mark instead of tinting the background, and a lost session that never shows an empty home.

### Do not touch
- Steam, PSN and Xbox `…Stats.tsx` (they already show four).
- `UserRaCard` (public profile's RA card), `/racha`'s `StreakYearHeatmap`, the four platforms' "year" routes and `HEATMAP_MAX_DAYS` (365).
- Translations: **no key is added or removed** (`cards.statsActivity` stays, as an accessible name).
- `proxy.ts`, `/authPage`, `useAuthSession`, the `jwt` callback.

---

### Task 1: profile card (four figures, empty state)
Files:
- `src/components/main-page/main-page-profile/main-page-profile-ra/main-page-profile-ra-stats/MainPageProfileRaStats.tsx` (+ its `.test.tsx`)
- `src/components/main-page/main-page-profile/main-page-profile-ra/MainPageProfileRa.tsx` (+ a test: create `MainPageProfileRa.test.tsx` beside it if none exists)

`MainPageProfileRaStats`:
- Read `const subject = useSubject()` (`@/context/SubjectContext`).
- **Own card** (`subject === null`): four `Figure look="card"` in the `grid grid-cols-2 gap-2`: Hardcore points (`tone="hardcore"`), True points, Softcore points, then **Total playtime**: `label={T.steam.totalPlaytime}`, `value={formatPlaytime(minutes ?? 0, T.steam, lang)}`, `loading={isLoading}`. Always rendered (0 minutes reads "0 min", `formatPlaytime`'s own output, as on the other platforms: the owner, 2026-12-17), never `col-span-2`.
- **Someone else's card** (`subject !== null`): as today minus the playtime: the three points figures and RetroRatio (`ratio === null ? '—' : decimal(ratio, lang, 2)`, unchanged).
- Update the comment on the hours: it no longer says "only when there are some".

`MainPageProfileRa`:
- In the head line's `Facts` (`items={[memberYear…, rank…]}`), on your own card only (`!subject`) add a third item after the rank: `` ratio !== null && `${T.profileStats.retroRatio} ${decimal(ratio, lang, 2)}` `` with `const ratio = retroRatio(user)` (`@/utils/raRatio`), `decimal` from `@/utils/utils`. Compute only when `user` is set.
- Empty state (the `Link href="/user"` with `T.profileRa.connect`): same text and target; it fills the column: add `flex-1 flex items-center justify-center text-center` to its classes (the column is already `flex flex-col h-full`).

Tests (cases):
- Own card: exactly four figures; the fourth is Total playtime; with `minutes: 0` it shows "0 min"; while loading it is `loading` (holds room); no RetroRatio figure.
- Someone else's card (mock `useSubject` to a subject): RetroRatio figure present, no playtime figure.
- `MainPageProfileRa` own card: the head line contains "RetroRatio" and the formatted ratio after the rank; on someone else's card it does not; with no `user.User` the connect link renders with `flex-1`.
- Replace the existing tests that assert "no play time figure when there are none kept" (they now contradict the spec).

Done when: tests pass; own card shows four figures with any RA data; types, lint, tests green.

---

### Task 2: title and heatmap
Files:
- `src/components/main-page/main-page-charts/MainPageCharts.tsx`
- `src/hooks/useHeatmapGrid.ts` (+ `useHeatmapGrid.test.ts`)
- `src/components/main-page/main-page-charts/MainPageHeatmap.tsx` (+ `MainPageHeatmap.test.tsx`, `MainPageHeatmapUntil.test.tsx`)
- `src/components/library-game-detail/library-detail-calendar/LibraryDetailCalendar.tsx`
- `src/components/achivements-line-chart/AchievementsLineChart.tsx`
- `src/components/main-page/main-page-skeleton/main-page-skeleton-body/MainPageSkeletonBody.tsx` (and `MainPageSkeleton.test.tsx` if a selector breaks)
- `src/lib/homeFit.ts` (+ `homeFit.test.ts`), `src/app/globals.css`

**Title** (`MainPageCharts.tsx`, the `<section>` around line 209): delete the `<h2 id={`${idPrefix}-title`}>…</h2>`; replace `aria-labelledby={`${idPrefix}-title`}` on the section with `aria-label={T.cards.statsActivity}`. Nothing else in the file changes for the title.

**`useHeatmapGrid.ts`**: the cell comes from the width alone.
- Constants: `HEATMAP_GAP = 3` (unchanged), `MIN_CELL = 12`, `MAX_CELL = 28`, `MIN_WEEKS = 6`, `MAX_WEEKS = 53` (from `HEATMAP_MAX_DAYS`, unchanged). Delete `MAX_STRETCH`.
- `measureHeatmapGrid(width: number, todayDow: number): HeatmapGrid`:
  - `width <= 0` → `UNMEASURED`.
  - `weeks = clamp(floor((width + GAP) / (MIN_CELL + GAP)), MIN_WEEKS, MAX_WEEKS)`
  - `cell = min(MAX_CELL, floor((width + GAP) / weeks) - GAP)`; `cellWidth = cell` (keep the field so callers stay typed; square always).
  - `days = min(HEATMAP_MAX_DAYS, weeks * 7 - (6 - todayDow))` (unchanged).
- `useHeatmapGrid(ref)`: no `reserved`, no `maxCell`; measures `box.clientWidth` only, same `ResizeObserver` and same equality check.
- Rewrite the doc comments to say: the width fixes the cell (12–28 px, square), a wider card shows more weeks up to a year, then bigger days; the height follows.
- Tests (replace the height-based ones): an unmeasured box asks for nothing; 1064 px → 53 weeks at 17 px; 1490 px → 53 weeks at 25 px; 637 px → 42 weeks at 12 px; 330 px → 22 weeks at 12 px; a very wide box (2000 px) stops at 28 px and 53 weeks; cells are always square; the grid never overflows the width (`weeks*cell + (weeks-1)*GAP <= width`); the Saturday / current-week day-count tests stay; never more than 365 days. Hook: sizes to the box's width; changing only the height changes nothing.

**`MainPageHeatmap.tsx`**:
- Remove `useMediaQuery`, `FIT_SCREEN`, `FIT_MAX_CELL` and their imports; `const grid = useHeatmapGrid(boxRef)`.
- The box (`<div ref={boxRef} … data-testid="heatmap-box">`): `className="relative w-full"` (no `flex-1`, no `min-h-36`). Its child is **in flow**, not `absolute inset-0`: `<div className="flex flex-col items-center gap-1">` (centres the grid only when it stops at 28 px). Keep everything inside as is (tooltip, month row, cells, legend; widths from `cellWidth`).
- Before the first measurement (`weeks === 0`) the box keeps a placeholder height so the card does not jump: add the class `min-h-37` to the box only while `weeks === 0` (148 px ≈ 7×12 + 6×3 + 14 + 14 + 8, the smallest real grid).
- The root `div` stays `flex flex-col w-full` but drop `flex-1 min-h-0` (it no longer fills a height).
- Comments that speak of "the height fixes the cell" or the fit screen go.
- Tests: update the ones that mock a box height; add: the grid's cell size follows a mocked `clientWidth` (e.g. 1064 → cells of 17 px in `gridTemplateRows`), and the box has no `flex-1`.

**`LibraryDetailCalendar.tsx`**: the wrapper `<div className="flex flex-col h-56">` becomes `<div className="flex flex-col">` (the heatmap sets its own height). Update its doc comment ("sized to its box" → "sized to its width").

**The overview row** (`MainPageCharts.tsx`, overview panel): the daily-chart `ChartCard` stops counting toward the row's height at `xl`, so the heatmap card sets it and the chart fills what is left:
- The daily `ChartCard` gets `className="xl:[contain:size]"`.
- Inside it, the wrappers between the card and the chart fill the height at `xl`: the `<div aria-hidden="true">` becomes `<div aria-hidden="true" className="flex-1 min-h-0 flex flex-col">`; if `SectionFallback` renders a wrapper element, give the chart path the same (check it; if it renders children directly, nothing to do).
- `AchievementsLineChart` gets an optional prop `fill?: boolean` (doc: "At xl, take the height it is given instead of 260 px (the home's overview row, sized by the heatmap)"). With `fill`, its root is `flex flex-col` with `xl:flex-1 xl:min-h-0` and the chart box is `h-[260px] xl:h-auto xl:flex-1 xl:min-h-0` (instead of `home-fit-chart h-[260px]`). Without `fill`, unchanged except that the `home-fit-chart` class goes (see below). `MainPageCharts` passes `fill`.
- Below `xl` (one column) nothing changes: the chart is 260 px.
- `MainPageSkeletonBody.tsx`: its daily-chart card gets the same `xl:[contain:size]`, its `AchievementsLineChart` gets `fill`, so the skeleton row has the real row's height.

**The fit-screen trim goes**:
- `globals.css`: delete the rule `.home-fit:not(:has(.home-cover)):has([data-stats-section="overview"]) .home-fit-chart { … }` and its two comment lines above it (around lines 909–912). Leave the rest of the `.home-fit` block.
- `homeFit.ts`: delete `FIT_MAX_CELL`, `MAX_TRIM` and the `--home-fit-trim` lines; `homeFit` keeps only remembering the profile's height (`HOME_PROFILE_KEY`, observers, `resize`) and `FIT_SCREEN` stays exported if anything else imports it (grep; delete it if nothing does). Rewrite its doc comment accordingly.
- `homeFit.test.ts`: delete the trim tests, keep / adapt the profile-height ones.
- `MainPageSkeleton.test.tsx` line ~45 selects `.home-if-classic .home-fit-chart path`: change the selector to something that still finds the skeleton's chart (e.g. a `data-testid` already there, or add `data-testid="daily-chart"` to the chart box in `AchievementsLineChart`).
- grep `home-fit-chart`, `home-fit-trim`, `FIT_MAX_CELL`, `MAX_TRIM` in `src/`: nothing may remain.

Done when: tests green; at `xl` the overview row's height is the heatmap card's; at 1920 px the cells are ~17 px and at 2560 px ~25 px, identical in Classic and Portada; no title above the stats tabs.

---

### Task 3: period pills hover (the mark lights up)
Files: `src/components/ui/Figure.tsx` (+ its test, `src/components/ui/Figure.test.tsx` or wherever Figure is tested).

Only the `bare` look, and only when the figure is pressable (`href` or `onClick`):
- `LOOKS.bare.press` becomes: `'text-left transition-colors focus-ring'` (the `isolate after:… hover:after:bg-ink/5` part goes).
- The mark span (`data-figure-mark`) for a **pressable** bare figure gets, besides today's classes: `transition-[color,translate,opacity] duration-(--motion-hover) group-hover/figure:text-accent group-focus-visible/figure:text-accent motion-safe:group-hover/figure:translate-x-0.5 motion-safe:group-focus-visible/figure:translate-x-0.5 group-hover/figure:before:content-(--mark) group-focus-visible/figure:before:content-(--mark)`, and instead of `group-first/figure:hidden` it gets `group-first/figure:opacity-0 group-hover/figure:opacity-100 group-focus-visible/figure:opacity-100` (so on the first figure the mark appears on hover). A **static** bare figure keeps today's mark classes exactly.
- The label of a pressable bare figure adds `transition-colors duration-(--motion-hover) group-hover/figure:text-text-main group-focus-visible/figure:text-text-main`.
- `group/figure` is already on the bare box; keep it.
- Why `before:content-(--mark)`: in the round design `--figure-mark` is empty, so the hover shows the signature "•"; in the slanted design both are "/". The component never reads `data-shape` (rule).
- Update the `LOOKS` comment for `bare`: "pressable: the mark lights in the accent and steps forward on hover and focus (#239)".
- Tests: a pressable bare figure has no `hover:after:bg-ink/5`, its mark has `group-hover/figure:text-accent` and `group-first/figure:opacity-0`; a static bare figure's mark keeps `group-first/figure:hidden` and has no hover class; `tile` and `card` press styles unchanged.
- Catalogue (`/design`): the `Figure` specimen needs no change unless it shows a pressable bare figure; if it shows none, add one pressable bare row (`onClick={() => {}}`) so the hover can be seen there.

Done when: tests green; `uiGuard.test.ts` green.

---

### Task 4: lost session
Files:
- `src/lib/authOptions.ts` (+ its test, `src/lib/authOptions.test.ts`; create it if none)
- `src/hooks/useSessionRecovery.ts` (new) + `src/hooks/useSessionRecovery.test.ts`
- `src/components/main-page/MainPage.tsx` (+ `MainPage.test.tsx` if it exists; else add cases there)

`authOptions.ts`:
- Extract the field copy of the `session` callback into `function sessionFromToken(session: Session, token: JWT): Session` (sync, no database): every line of today's callback except `raid`.
- `authOptions.callbacks.session`: `const s = sessionFromToken(session, token)`; then read the key in a guard like `jwt`'s: `try { s.user.raid = (await loadUser(token.id))?.raid ?? undefined } catch (err) { console.error('[auth] could not read the RA key for the session', err) }` (comment: "A database blip should not sign anyone out; the server's routes then read the key as missing.") Return `s`.
- `authHandlerOptions.callbacks.session`: `return sessionFromToken(params.session, params.token)`, no database read, no `delete raid` needed. Comment: the browser's session never carries the key and never waits on the database, so a blip cannot turn a signed-in browser into a signed-out one (#239).
- Keep `if (token)` semantics (return the session untouched when there is no token).
- Tests: with `loadUser` mocked to throw, `authOptions` session resolves with the user's fields and `raid` undefined (and logs); `authHandlerOptions` session never calls `loadUser` and has no `raid`; with `loadUser` resolving, `authOptions` session carries `raid`.

`useSessionRecovery(active: boolean): void` (`src/hooks/useSessionRecovery.ts`):
- Doc: the server renders the home only with a session, so a client that reads none there is a mismatch (a failed session read). It asks once more; a session back means the provider is stale and only a reload resyncs it (next-auth's `update()` does nothing without a session); none means sign in.
- In a `useEffect` on `[active]`: if not active, return. `let cancelled = false`. `getSession()` (`next-auth/react`).then(s => { if cancelled return; if (s && mayReload()) window.location.reload(); else window.location.assign('/authPage') }).catch(() => { if (!cancelled) window.location.assign('/authPage') }). Cleanup sets `cancelled = true`.
- `mayReload()` (inline helper, < 15 lines): reads `sessionStorage['session-recovery-at']`; if a timestamp less than 60 000 ms old is there, return false; else write `Date.now()` and return true. Storage throwing → return false (go to sign in rather than risk a loop).
- No setState anywhere (the effect only starts work).
- Tests (`renderHook`, mock `next-auth/react`'s `getSession`, stub `window.location` reload/assign, fake timers or a mocked `Date.now`): inactive does nothing; active + session → reload once and writes the mark; active + session + a fresh mark → assign `/authPage`; active + null → assign `/authPage`; active + rejected → assign `/authPage`; unmount before it answers → nothing.

`MainPage.tsx`:
- `useSessionRecovery(status === 'unauthenticated')` right after `useAuthSession()`/`useRaLinked()` (hooks before any return).
- The skeleton guard becomes: `if ((status === 'loading' && !session) || status === 'unauthenticated') return <MainPageSkeleton />`, with the comment extended: "Signed out here means the session read failed (the server rendered the home with one): hold the skeleton while useSessionRecovery asks again; never a home of zeros (#239)."
- Test: with `useAuthSession` mocked to `unauthenticated`, `MainPage` renders the skeleton and calls `useSessionRecovery(true)` (or `getSession`); with `authenticated` it does not.

Done when: tests green; no `getServerSession` or `useSession` added; `set-state-in-effect` lint clean.

---

### Task 5: docs (after tasks 1–4)
- `docs/worklog.md`: entry at the top (template there): did / why / decisions (each with "the owner, 2026-12-17") / open (D, more history, if wanted, is a separate issue; production logs for 5a not checked) / watch out (the overview row's height is the heatmap's now; `--home-fit-trim` is gone).
- `docs/design-system.md`: line ~118 (the `FIT_MAX_CELL` sentence) → the heatmap's cell comes from its width (12–28 px, square), the same in every layout; line ~348 drop the `--home-fit-trim` clause (keep the rest of the sentence true: the profile column's min-height is still there); in the `Figure` lines (~168, ~378) add: a pressable bare figure lights its mark on hover and focus, never a background (#239).
- `docs/accounts.md` (near the session notes, lines ~99–110): the cause (the `session` callback's unguarded `loadUser`), the fix (`sessionFromToken`, the browser's session never reads the database), the home's recovery (`useSessionRecovery`), and what was ruled out: browsers share cookies across ports, so `localhost:3000` vs `:3001` alone does not lose the session; `NEXTAUTH_URL` on another port only affects sign-in redirects.
- `docs/designs.md`: a row for the canvas (date 2026-12-17, link, for #239, v1 with the two artboards and the picks, built on this branch).
- `docs/home-overview-239-plan.md`: this brief (the plan doc the design process asks for).

---

### States, sizes, accessibility
- Loading: figures `loading`; the heatmap draws its loading grid at the measured width (unchanged behaviour); the home skeleton's overview row matches the real row (task 2).
- Error: unchanged (`SectionFallback`).
- Signed out after a server render: skeleton, then reload or sign in (task 4).
- Sizes to check (by the lead, in a browser): 390, 1280×800, 800×450, 760×360, 2560; both home layouts; Firefox. Touch: the pills keep `focus-ring`; no new small controls.
- The stats section keeps an accessible name; the pills' focus shows the same lit mark plus the focus ring; `motion-reduce` moves nothing.

### Checks (every task)
`npm test`, `npm run lint`, the type check (`npx tsc --noEmit`). Do not commit, push, branch or open PRs. Do not disable a rule, a test or a guard to pass.

---

## Round 2 (the owner's screenshots at 1747×920, 2026-12-17)

- **Pills:** the stats section is `px-4 pb-4 pt-8 fit:pt-5` (was `p-4 fit:pt-0`), the skeleton too.
- **Facts:** "Global rank #N" and "RetroRatio 2,88" are each a `whitespace-nowrap` span in the RA card's head line.
- **Heatmap, "GitHub but filling":** always 53 weeks; `cell = clamp(floor((w + 3) / 53) - 3, 17, 28)`; narrower than the
  year at 17 px → the grid scrolls sideways (`useScrollFade({ fromEnd: true })`), the tooltip outside the scroller.
  Minimum 17 rather than 18 so a 1920 px screen (box ~1064 px) shows the year whole (the owner's pick).
- **Recently played, "fixed rows, keep one screen":** rows at their natural height (no `ROW_STYLE`, no fit-block grow
  rule). The list box is `lg:h-0 lg:flex-1` with a six-row `minHeight` measured by `useFitRows(6)`. It checks each
  row's actual bottom. Desktop renders up to 12 games and keeps rows that do not fit whole `invisible`.
  A single column shows up to six games. The owner chose to keep the one-screen home on tall screens, so the space is filled with more games instead of taller cards.
