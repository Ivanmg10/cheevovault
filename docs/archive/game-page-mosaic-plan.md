# Game page: achievements mosaic, screenshots, missables — plan (#240)

> **Archived 2026-12-18 (#246):** built and merged to `develop` (#247); this is its history. The look today: `docs/design-system.md`.

Issue #240, the `## Spec` and `## Design` comments on it, and the approved canvas
(https://claude.ai/artifact/G85jqYdMdbS5Cqic1ZX9vK, **row v2**, owner, 2026-12-17). This file is the brief the build follows;
it stands alone.

## What changes

1. **A mosaic view of the achievements** on every game page (RA, Steam, PSN, Xbox), beside today's table.
   - A switch "Table / Mosaic" at the end of the table's toolbar.
   - The choice is kept **in this browser only**; the table is the default.
   - The toolbar's filter, search and sort, and PSN's DLC tabs, apply to the mosaic as they do to the table.
   - The mosaic is drawn by each platform's existing `BadgeGrid` adapter:
     - icons are 56 px;
     - under the "all" filter, the icons split into **unearned, then earned**, each group under a head
       "label / count";
     - under each icon goes the platform's own figure.
   - A click or tap opens **the table's own detail window**, so pinning works there.
2. **The screenshots in the game's hero**:
   - each shown at most at its real size, never upscaled;
   - the box is the image, and the blurred copy behind it goes;
   - a narrow one is centred in its column, its caption centred under it.
3. **The missables panel (RA)** folds above the toolbar and starts closed. It contains
   - a head "Missable / 2" (danger label, the mark, the count). While closed, a decorative row of grayscale (24 px on phones, 28 px from sm)
     badges with danger rings wraps under the count on phones. Opening the panel removes the row.
   - the missables as cards in a grid: the 48 px icon with the mosaic's danger ring and corner, the name, RA's
     description, and the points. The name and description each take one line. If either is cut, hover or focus
     shows both in full.

   Behaviour unchanged: RA only, only the unearned ones, hidden at 0, `id="missables"` (the hero chip links to it).

## Decisions (who)

- **The owner, 2026-12-18 (polish block 2, version B)** chose mosaic tiles for the game page's loading skeleton
  when the mosaic is saved. Steam, PSN and Xbox use the library's achievement count when known. Otherwise the
  skeleton draws 60 tiles. Compare pages keep the table skeleton.
- **The owner, 2026-12-18** requested a closed fold and equal-height cards with the full clipped text on hover.
  The approved [Polish · piloto perdibles v1](https://claude.ai/artifact/G85jqYdMdbS5Cqic1ZX9vK) version B (v1.1)
  replaces A2. Both states keep a light red fill and a 2 px muted danger ring (`ring-danger/45`, owner 2026-12-18: the full red was too bright). The chevron turns up when open.
- **The owner, 2026-12-17:**
  - stored in this browser, not synced;
  - same toolbar for both views;
  - a tap opens the window and the tooltip is for mouse and keyboard;
  - the table is the default;
  - missables behaviour unchanged, look A2;
  - pin from the window and reveal with the existing eye;
  - figure: RA points, Xbox gamerscore, Steam and PSN global rarity;
  - screenshots A, centred;
  - mosaic v2 as drawn: groups, 56 px, the figure under each icon.
- **The lead (in this brief):**
  - Group heads reuse the table's filter words (`T.gameInfoTable.filterUnearned` "Sin obtener",
    `filterEarned` "Obtenidos"); the canvas's "Pendientes / Conseguidos" were placeholder words.
  - An earned figure is coloured only on RA (hardcore/softcore); the other platforms use `text-text-main`
    when earned and `text-text-secondary` when not.
  - On a phone the switch shows only its icons (`compact`, as the library's), with the names for screen readers.
  - The loading skeleton stays table-shaped (it is drawn before the browser's choice can be read).
  - The hero chip and incoming links with `#missables` open the fold. Closing it clears that fragment.

## The pieces, by task

Three tasks. **1 and 3 share no file and can run together; 2 needs 1.** Every path is from the repo root.

### Task 1: library pieces

1. **`src/components/badge-grid/BadgeGrid.tsx`** (and `src/types/badgeGrid.ts` if the props type lives there):
   - `badgeSize?: 40 | 48 | 56`.
     - Size 56 is `w-14 h-14`, image 56, in `badge-grid-badge/BadgeGridBadge.tsx`'s `BADGE_SIZES`.
     - At 56 the list and its loading skeleton use `grid grid-cols-[repeat(auto-fill,3.5rem)] justify-between content-start gap-x-1.5 gap-y-2`.
       Fixed 56 px columns spread edge to edge, leaving no empty strip on the right.
     - Sizes 40 and 48 keep `gap-1` exactly: the contract test checks it.
   - `onSelect?: (a: T) => void`. When given, a click on a badge calls `onSelect(a)` after hiding the tooltip, and the
     grid renders **no window of its own** (`detail` is not used).
   - `figure?: (a: T) => ReactNode`. When given, the badge's `<li>` is `relative group/badge flex flex-col
     items-center gap-1`, and under the button goes
     `<span className="text-xs font-bold leading-none tabular-nums">{figure(a)}</span>`. Without it, the `<li>` is
     unchanged.
   - Export `export type BadgeGridOverrides<T> = Pick<BadgeGridProps<T>, 'onSelect' | 'figure' | 'sections'>`.
2. **The four adapters**:
   - `achievement-grid/AchievementGrid.tsx` (RA), `steam/steam-achievement-grid/SteamAchievementGrid.tsx`,
     `xbox/xbox-achievement-grid/XboxAchievementGrid.tsx`, `psn/psn-trophy-grid/PsnTrophyGrid.tsx`.
   - Widen their `badgeSize` to `40 | 48 | 56`.
   - Add `grid?: BadgeGridOverrides<Item>`. When `grid` is given:
     - pass `onSelect={grid.onSelect}` and `figure={grid.figure}`;
     - pass `sections={grid.sections}` **even when it is `undefined`**. PSN must then not split by DLC: the game
       page's DLC tabs already do that.
     - RA's `AchievementGrid` also leaves out its own line counting the missables (the "N missable" note above the
       grid); the page's missables block says it.
   - Without `grid`, every adapter behaves exactly as today.
3. **`src/components/missable-corner/MissableCorner.tsx`** (new):
   - the red corner mark that `AchievementGrid` draws today on a missable badge, moved here as is (its classes and
     its `IconAlertTriangle`);
   - `AchievementGrid` uses it, and the missables block will too (task 2);
   - `aria-hidden`, no props.
4. **`src/components/count-head/CountHead.tsx`** (new): a group's head "label / count".
   - Signature:

     ```ts
     export default function CountHead({ label, count, tone = 'muted', as = 'h3', id }: {
       label: string; count: number; tone?: 'muted' | 'danger'; as?: ElementType; id?: string
     })
     ```

   - It renders
     `<Kicker as={as} id={id} size="sm" tone={tone}><Facts items={[label, <span className="text-text-main tabular-nums">{count.toLocaleString(lang)}</span>]} /></Kicker>`,
     with `lang` from the language hook the other components use.
   - Reuse `ui/Kicker` and `ui/Facts`. No hand-made mark.
5. **`src/components/ui/ListRow.tsx`**: a new prop `look?: 'plain' | 'card'`, default `'plain'`, which is exactly
   today.
   - `'card'`: the row is `LIST_ROW` with `items-start` for `items-center` and `p-3` for `px-2.5 py-1.5`, plus
     `bg-bg-main ring-1 ring-inset ring-ink/[0.06]`. Write it as its own constant `LIST_ROW_CARD`: never rely on
     two conflicting utilities in one class string.
   - The media box in `'card'` is `w-12 h-12 shrink-0 flex items-center justify-center`, with no `overflow-hidden`,
     no background and no radius, so the media's own ring shows.
   - Keep `LIST_ROW` exported and unchanged.
   - Add the `look="card"` specimen next to `ListRow`'s in the design catalogue (`src/components/design-catalog`,
     where `ListRow` is shown).
6. **Tests**:
   - `BadgeGrid.contract.test.tsx` (or a new `BadgeGrid.test.tsx`):
     - `onSelect` is called with the item and no dialog opens;
     - `figure` renders under each badge;
     - size 56 uses the 56 classes and the 56 gap;
     - an adapter given `grid` passes all three.
   - `CountHead.test.tsx`: the label and count are read; the mark is hidden from a screen reader, which hears a
     comma; the danger tone has `text-danger`.
   - `ListRow.test.tsx`: `look="card"` has the card classes; the default is unchanged.
   - `MissableCorner.test.tsx`: renders, `aria-hidden`.

**Done when** the pieces above exist, every existing test still passes unchanged (other than additions), and
`npx tsc --noEmit`, `npm run lint` and `npm test` pass.

### Task 2: the switch, the mosaic in the shell, the missables block, texts (after task 1)

1. **Texts.** Four keys in `gameInfoTable`, in all nine files under `src/translations/` (`en.ts` defines the type).
   Exact values:

   | key | en | es | de | fr | it | ja | pl | pt | ru |
   |---|---|---|---|---|---|---|---|---|---|
   | `viewLabel` | Achievements view | Vista de los logros | Ansicht der Erfolge | Affichage des succès | Vista degli obiettivi | 実績の表示 | Widok osiągnięć | Vista das conquistas | Вид достижений |
   | `viewTable` | Table | Tabla | Tabelle | Tableau | Tabella | 表 | Tabela | Tabela | Таблица |
   | `viewMosaic` | Mosaic | Mosaico | Mosaik | Mosaïque | Mosaico | グリッド | Mozaika | Mosaico | Мозаика |
   | `missablesHead` | Missable | Perdibles | Verpassbar | Manquables | Mancabili | 取り逃し可能 | Do przegapienia | Perdíveis | Упускаемые |

   After the missables change, check whether `gameInfoTable.missableText` and `plurals.missableCount` are
   referenced anywhere. If not, delete them from all nine files.
2. **`src/components/achievement-view-toggle/AchievementViewToggle.tsx`** (new): a copy of the shape of
   `library-layout-toggle/LibraryLayoutToggle.tsx`.
   - It uses the same `SegmentedControl`, `size="md"` and the `compact` option (icons only on a phone).
   - `export type AchievementLayout = 'table' | 'mosaic'` and
     `export const ACHIEVEMENT_LAYOUTS = ['table', 'mosaic'] as const`.
   - Props: `{ value: AchievementLayout; onChange: (layout: AchievementLayout) => void }`.
   - Options: `table` with `IconList` and `T.gameInfoTable.viewTable`; `mosaic` with `IconLayoutGrid` and
     `T.gameInfoTable.viewMosaic`. The group's `aria-label` is `T.gameInfoTable.viewLabel`.
   - Its test mirrors `LibraryLayoutToggle.test.tsx`.
3. **`src/components/achievement-table-toolbar/AchievementTableToolbar.tsx`**: a new slot `view?: ReactNode`,
   rendered right after the sort `Select`, in the same row and group as it.
4. **`src/types/achievementTable.ts`**: add

   ```ts
   export type MosaicGrid<T> = {
     items: T[]
     onSelect: (t: T) => void
     sections?: BadgeGridProps<T>['sections']
     figure: (t: T) => ReactNode
   }
   ```

5. **`src/utils/achievementTable.ts`**: add
   `mosaicFigure(row: CompareAchievement, source: GameSource, lang: string): { text: string; tone: 'hardcore' | 'softcore' | 'main' | 'muted' } | null`.
   - `ra`: `row.points` in `lang`. The tone is `hardcore` or `softcore` when earned (`row.hardcore`), `muted` when not.
   - `xbox`: the gamerscore written as the Xbox gamerscore column of `XboxGameInfoTable` writes it. The tone is
     `main` when earned, `muted` when not.
   - `steam` and `psn`: the global rarity written exactly as `ui/RarityBadge` writes it (through `formatRarity`).
     The tone is `main` when earned, `muted` when not.
   - It returns `null` when the platform's value is missing.
   - Tests for each platform, earned and not, and missing.
6. **`src/components/achievement-table/AchievementTable.tsx`** (the shell):
   - **New prop** `mosaic?: (grid: MosaicGrid<T>) => ReactNode`.
   - **The choice:** `const [layout, setLayout] = useStoredChoice<AchievementLayout>('game-achievement-layout', ACHIEVEMENT_LAYOUTS, 'table')`
     (`src/hooks/useStoredChoice.ts`). Do **not** add the key to `src/utils/syncedPreferences.ts`. The mosaic shows
     only when `mosaic` is given and `layout === 'mosaic'`.
   - **The switch:** pass `view={mosaic && <AchievementViewToggle value={layout} onChange={setLayout} />}` to the
     toolbar.
   - **Lookup:** `const entryOf = new Map(entries.map((e) => [e.item, e]))`, from the entries the shell already
     builds.
   - **The body, mosaic view.** Keep the empty-filter `<p>` as it is. Instead of the `FoldList` table, render:

     ```tsx
     <div className="enter-rise">{mosaic({
       items: table.filtered.map((e) => e.item),
       onSelect: (t) => <open the shell's window for that entry, as a row's `onOpen` does>,
       sections: table.filter === 'all' ? groups : undefined,
       figure: (t) => <span className={TONE[f.tone]}>{f.text}</span> or null,
     })}</div>
     ```

     - `f = mosaicFigure(entryOf.get(t).row, source, lang)`.
     - `TONE` is `{ hardcore: 'text-hardcore', softcore: 'text-softcore', main: 'text-text-main', muted: 'text-text-secondary' }`.
     - All the filtered achievements, not the folded first rows.
   - **`groups`** is a `sections` value:
     - `split` returns the unearned then the earned, by `entryOf.get(t).row.earned`, leaving out an empty part.
     - `wrap(id, list)` returns
       `<div className="flex flex-col gap-2.5 [&:not(:first-child)]:mt-5"><CountHead label={…} count={…} />{list}</div>`.
     - The label is the toolbar tab's label for that filter: unearned / earned.
     - The count is that part's size among `table.filtered`.
   - **The window** (`AnimatePresence` + `AchievementTableDetail`) stays as it is and serves both views.
   - **Table view:** unchanged when `layout` is `table` or `mosaic` is not given.
7. **The four table adapters** pass `mosaic`, each rendering its platform's grid adapter at `badgeSize={56}` with
   `grid={grid}` and the list `grid.items`:
   - `src/components/game-info-table/GameInfoTable.tsx` → `AchievementGrid`, with the game's id, title, total and
     distinct players taken from the same `gameData` the table uses.
   - `src/components/steam/steam-game-info-table/SteamGameInfoTable.tsx` → `SteamAchievementGrid`.
   - `src/components/psn/psn-game-info-table/PsnGameInfoTable.tsx` → `PsnTrophyGrid`, with its `groups`.
   - `src/components/xbox/xbox-game-info-table/XboxGameInfoTable.tsx` → `XboxAchievementGrid`.
8. **`src/components/missable-panel/MissablePanel.tsx`**, rewritten. Same signature and the same `MISSABLES_ID`
   export. Return `null` when `views` is empty. Control the danger accordion with `useLocationHash` and
   `useWhenChanged`. On manual close, remove `#missables` with `history.replaceState`.

   ```tsx
   <AccordionItem id={MISSABLES_ID} tone="danger" className="scroll-mt-24" open={open} onOpenChange={onOpenChange}
     title={<span className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
       <CountHead as="span" label={T.gameInfoTable.missablesHead} count={views.length} tone="danger" />
       {!open && <span aria-hidden="true" className="flex flex-wrap gap-1 sm:gap-1.5">{/* 24 px badges, 28 px from sm */}</span>}
     </span>}>
     <ul className="grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(21.25rem,1fr))]">
       {/* one per view */}
       <li><ListRow look="card" {...handlers} onClick={v.onOpen}
         media={<span className="relative block w-12 h-12 rounded-box overflow-hidden ring-2 ring-danger">
                  <Image … 48×48, unoptimized={unoptimized}, className="w-12 h-12 object-cover grayscale opacity-40" alt="" />
                  <MissableCorner />
                </span>}
         title={<the name, as today>}
         sub={<the achievement's description from the view's row>}
         trailing={<span className="text-[0.8125rem] font-bold tabular-nums text-text-secondary">{points in lang} {T.libraryDetail.pointsShort}</span>} /></li>
     </ul>
   </AccordionItem>
   ```

   - Each row uses `useOverflowTip` to show `CursorTooltip` only when a line overflows. It follows the pointer
     or appears at the row's top right on focus. Leaving or blurring the row hides it.
9. **Tests**:
   - **`AchievementTable.contract.test.tsx`**, a new `describe.each(PLATFORMS)('$name, as a mosaic')` with:
     - the switch starts on the table and says which view is on;
     - choosing the mosaic shows one badge per achievement of the filter, in the table's order;
     - the earned filter shows only the earned;
     - under all, two groups: unearned then earned, each head with its count;
     - a search narrows it, and one with no match says so;
     - a badge opens the same window as a row (the dialog with its name), and pins from there where the
       platform can;
     - the figure under a badge (RA points, Steam/PSN rarity, Xbox gamerscore);
     - the choice survives a remount through `localStorage` key `game-achievement-layout`.
   - **The missables block** (the `hasNotice` describe)
     - the closed head previews each unearned missable and the open grid allows a single column to shrink on phones.
     - it sits above the table with the head "Missable" and the count, lists only the unearned with their
       description and points, and a card opens its window;
     - it starts closed, opens on `#missables` and clears the fragment on manual close;
     - it is absent when none is left to lose.
   - **`src/utils/syncedPreferences.test.ts`**: `game-achievement-layout` is in the list of keys that are not
     synced.

**Done when** all four game pages show the switch and the mosaic as above, the missables block is the new one, and
`npx tsc --noEmit`, `npm run lint` and `npm test` pass.

### Task 3: the hero's screenshots (independent)

1. **`src/components/game-hero/game-hero-media/GameHeroMedia.tsx`**. The `shots` prop and `GameHeroShot` are
   unchanged: at most 2, `null`s dropped, one alone spans both columns.
   - `MEDIA_GRID` becomes `grid grid-cols-2 gap-2 items-start` (no `lg:flex-1 lg:min-h-0`). Delete `MEDIA_ROWS` and
     `MEDIA_BOX`.
   - Each `<figure>`: `flex flex-col items-center gap-1.5 m-0 min-w-0 text-center` (`col-span-2` when alone).
   - **The blurred background image goes.**
   - The image is `next/image` with `width={0} height={0} unoptimized` and
     `className="block w-auto h-auto max-w-full"`. So it is never larger than its natural size, and never wider than
     its column.
   - It sits in a wrapper:
     - `<a href={full} target="_blank" rel="noopener noreferrer">` when `full` is given, else a `<div>`;
     - wrapper classes: `inline-block max-w-full rounded-tile overflow-hidden ring-1 ring-ink/10`;
     - the link also has `hover:ring-2 hover:ring-accent/60 focus-ring transition-shadow`.
   - The caption stays: `text-[0.8125rem] text-text-secondary truncate max-w-full`.
2. **`src/components/game-info-skeleton/GameInfoSkeleton.tsx`**, and its test: replace the uses of `MEDIA_ROWS` /
   `MEDIA_BOX` with `MEDIA_GRID` and a `Skeleton` box `w-full aspect-[320/224]` per cell. The skeleton keeps two
   cells.
3. **`src/components/game-hero/GameHero.test.tsx`**:
   - the existing media cases keep passing;
   - add: one image per screenshot (no blurred copy);
   - add: the image has `w-auto h-auto max-w-full` and no fixed box;
   - add: a figure centres its image and caption (`items-center`, `text-center`).

**Done when** the hero draws its screenshots as above on all four platforms (they share this component) and the
checks pass.

## Do not touch

- The compare table, the pinned achievements, the home's, the library's and the groups' grids (they get the
  `BadgeGrid` additions only as unused optional props).
- The hero's cover and the page's blurred background.
- `src/utils/syncedPreferences.ts`.
- Any API route or migration.
- Xbox stays admin-only: nothing here changes its gate.

## States, sizes, accessibility

- **Loading:** the page's `GameInfoSkeleton`, as today; RA's grid adapter keeps its own image preload skeleton.
- **Empty filter or search:** the table's own text, in both views.
- **No achievements:** the shell's `EmptyState`, as today.
- **Sizes:** check at 390, 1280×800 (Steam Deck), 800×450 and 760×360 (AYN Thor, touch) and 2560.
  - The switch is icons-only below `sm`.
  - The mosaic wraps.
  - The missables cards go to one column on a phone.
- **Accessibility:**
  - the switch is a `SegmentedControl` (radio semantics, the state not by colour alone);
  - badges are buttons with their `aria-label` (name and state), as today;
  - the tooltip shows on focus;
  - group heads use `h3`. The missables `CountHead` is a span inside the accordion's `h3` button.
  - the mark is hidden and read as a comma (`Facts`).

## Docs (lead, at the end)

- `docs/worklog.md` entry.
- `docs/platform-shells.md`: the shell's `mosaic` and the grid adapters' `grid`, plus the missables fold.
- `docs/design-system.md`: `ListRow` `look="card"`, `BadgeGrid` 56, `figure`, `onSelect` and the danger accordion.
- `docs/designs.md`: the canvas row.
